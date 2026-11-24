create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  full_name text not null,
  student_id text,
  role text not null default 'customer' check (role in ('admin','customer')),
  student_verified boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references categories(id),
  name text not null,
  description text,
  price numeric(12,2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  sku text unique not null,
  course_codes text[] not null default '{}',
  is_active boolean not null default true,
  is_preorder boolean not null default false,
  release_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on products(category_id);
create index if not exists idx_products_course_codes on products using gin(course_codes);

create table if not exists coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_percent numeric(5,2),
  discount_amount numeric(12,2),
  min_order_amount numeric(12,2) not null default 0,
  max_uses integer,
  used_count integer not null default 0,
  expires_at timestamptz,
  is_active boolean not null default true,
  constraint coupon_discount_check check (
    discount_percent is not null or discount_amount is not null
  )
);

create table if not exists carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references carts(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity integer not null check (quantity > 0),
  unique(cart_id, product_id)
);

create table if not exists pickup_slots (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  capacity integer not null check (capacity > 0),
  reserved_count integer not null default 0 check (reserved_count >= 0),
  is_active boolean not null default true,
  check (ends_at > starts_at),
  check (reserved_count <= capacity)
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  subtotal numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  student_discount numeric(12,2) not null default 0,
  coupon_id uuid references coupons(id),
  pickup_slot_id uuid references pickup_slots(id),
  status text not null default 'pending' check (status in ('pending','paid','processing','ready','completed','cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','failed','expired')),
  payment_provider text,
  payment_reference text,
  request_reference_number text unique not null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  idempotency_key text not null,
  unique(user_id, idempotency_key)
);

create index if not exists idx_orders_user on orders(user_id);
create index if not exists idx_orders_payment_ref on orders(payment_reference);
create index if not exists idx_orders_request_ref on orders(request_reference_number);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null
);

create table if not exists order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  old_status text,
  new_status text not null,
  changed_by uuid references users(id),
  created_at timestamptz not null default now()
);

create table if not exists payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text unique not null,
  request_reference_number text,
  event_type text,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

-- Enable RLS. The backend uses the service-role key and performs authorization in Express.
alter table users enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table coupons enable row level security;
alter table carts enable row level security;
alter table cart_items enable row level security;
alter table pickup_slots enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table order_status_history enable row level security;
alter table payment_events enable row level security;

create or replace function reserve_pickup_slot(p_user_id uuid, p_slot_id uuid)
returns jsonb
language plpgsql
security definer
as $$
declare s pickup_slots%rowtype;
begin
  select * into s from pickup_slots where id = p_slot_id for update;
  if not found or not s.is_active then raise exception 'Pickup slot is not available'; end if;
  if s.starts_at <= now() then raise exception 'Pickup slot has already started'; end if;
  if s.reserved_count >= s.capacity then raise exception 'Pickup slot is full'; end if;

  update pickup_slots
  set reserved_count = reserved_count + 1
  where id = p_slot_id;

  return jsonb_build_object(
    'slot_id', p_slot_id,
    'reserved', true,
    'remaining_capacity', s.capacity - s.reserved_count - 1
  );
end;
$$;

create or replace function transition_order_status(p_order_id uuid, p_status text, p_changed_by uuid)
returns jsonb
language plpgsql
security definer
as $$
declare old_status text;
begin
  select status into old_status from orders where id = p_order_id for update;
  if old_status is null then raise exception 'Order not found'; end if;

  if old_status = 'cancelled' or old_status = 'completed' then
    raise exception 'Order is already in a final state';
  end if;

  if p_status not in ('pending','paid','processing','ready','completed','cancelled') then
    raise exception 'Invalid order status';
  end if;

  if p_status = 'processing' or p_status = 'ready' or p_status = 'completed' then
    if not exists (select 1 from orders where id = p_order_id and payment_status = 'paid') then
      raise exception 'Order cannot advance before payment is verified';
    end if;
  end if;

  update orders set status = p_status where id = p_order_id;
  insert into order_status_history(order_id, old_status, new_status, changed_by)
  values(p_order_id, old_status, p_status, p_changed_by);

  return jsonb_build_object('order_id',p_order_id,'old_status',old_status,'new_status',p_status);
end;
$$;

create or replace function create_order_atomic(
  p_user_id uuid,
  p_items jsonb,
  p_coupon_code text,
  p_pickup_slot_id uuid,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
as $$
declare
  existing orders%rowtype;
  item jsonb;
  prod products%rowtype;
  coupon coupons%rowtype;
  user_row users%rowtype;
  slot pickup_slots%rowtype;
  oid uuid;
  subtotal numeric := 0;
  coupon_discount numeric := 0;
  student_discount numeric := 0;
  total numeric := 0;
  qty integer;
  request_ref text;
begin
  select * into existing
  from orders
  where user_id = p_user_id and idempotency_key = p_idempotency_key;

  if existing.id is not null then
    return jsonb_build_object(
      'order_id', existing.id,
      'status', existing.status,
      'payment_status', existing.payment_status,
      'total', existing.total,
      'idempotent', true
    );
  end if;

  if jsonb_array_length(p_items) = 0 then raise exception 'Cart is empty'; end if;

  select * into user_row from users where id = p_user_id and is_active = true;
  if user_row.id is null then raise exception 'User not found'; end if;

  -- Lock each product row while calculating the server-side price and stock.
  for item in select * from jsonb_array_elements(p_items) loop
    qty := (item->>'quantity')::integer;
    if qty <= 0 then raise exception 'Invalid quantity'; end if;

    select * into prod
    from products
    where id = (item->>'productId')::uuid and is_active = true
    for update;

    if prod.id is null then raise exception 'Product not found: %', item->>'productId'; end if;

    if not prod.is_preorder and prod.stock < qty then
      raise exception 'Insufficient stock for %', prod.name;
    end if;

    subtotal := subtotal + prod.price * qty;
  end loop;

  if p_coupon_code is not null then
    select * into coupon
    from coupons
    where upper(code) = upper(p_coupon_code)
      and is_active = true
      and (expires_at is null or expires_at > now())
      and (max_uses is null or used_count < max_uses)
    for update;

    if coupon.id is null then raise exception 'Invalid or expired coupon'; end if;
    if subtotal < coupon.min_order_amount then raise exception 'Coupon minimum order amount not reached'; end if;

    if coupon.discount_percent is not null then
      coupon_discount := least(subtotal, round(subtotal * coupon.discount_percent / 100, 2));
    else
      coupon_discount := least(subtotal, coupon.discount_amount);
    end if;
  end if;

  -- Campus-specific feature #1: verified student discount.
  if user_row.student_verified = true then
    student_discount := least(
      greatest(0, subtotal - coupon_discount),
      round(greatest(0, subtotal - coupon_discount) * 0.10, 2)
    );
  end if;

  total := greatest(0, subtotal - coupon_discount - student_discount);

  -- Campus-specific feature #2: capacity-controlled pickup slot.
  if p_pickup_slot_id is not null then
    select * into slot from pickup_slots
    where id = p_pickup_slot_id
      and is_active = true
      and starts_at > now()
      and reserved_count < capacity
    for update;

    if slot.id is null then raise exception 'Pickup slot is unavailable or full'; end if;

    update pickup_slots set reserved_count = reserved_count + 1 where id = slot.id;
  end if;

  request_ref := 'CB-' || replace(gen_random_uuid()::text, '-', '');

  insert into orders(
    user_id, subtotal, discount, total, student_discount, coupon_id,
    pickup_slot_id, status, payment_status, payment_provider,
    request_reference_number, idempotency_key
  )
  values(
    p_user_id, subtotal, coupon_discount + student_discount, total, student_discount,
    coupon.id, p_pickup_slot_id, 'pending', 'unpaid', 'maya',
    request_ref, p_idempotency_key
  )
  returning id into oid;

  for item in select * from jsonb_array_elements(p_items) loop
    qty := (item->>'quantity')::integer;
    select * into prod from products where id = (item->>'productId')::uuid for update;

    insert into order_items(order_id, product_id, quantity, unit_price)
    values(oid, prod.id, qty, prod.price);

    if not prod.is_preorder then
      update products set stock = stock - qty, updated_at = now() where id = prod.id;
    end if;
  end loop;

  if coupon.id is not null then
    update coupons set used_count = used_count + 1 where id = coupon.id;
  end if;

  insert into order_status_history(order_id, new_status, changed_by)
  values(oid, 'pending', p_user_id);

  return jsonb_build_object(
    'order_id', oid,
    'request_reference_number', request_ref,
    'subtotal', subtotal,
    'coupon_discount', coupon_discount,
    'student_discount', student_discount,
    'total', total,
    'status', 'pending',
    'payment_status', 'unpaid',
    'idempotent', false
  );
end;
$$;
