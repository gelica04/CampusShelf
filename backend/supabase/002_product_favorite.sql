begin;

create table if not exists public.product_favorites (
  user_id uuid not null references public.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create index if not exists idx_product_favorites_recent
  on public.product_favorites(user_id, created_at desc, product_id desc);

alter table public.product_favorites enable row level security;
revoke all on public.product_favorites from public, anon, authenticated;
grant select, insert, delete on public.product_favorites to service_role;

commit;
