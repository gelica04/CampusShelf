begin;

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, user_id)
);

create index if not exists idx_product_reviews_recent
  on public.product_reviews(product_id, created_at desc, id desc);

alter table public.product_reviews enable row level security;
revoke all on public.product_reviews from public, anon, authenticated;
grant select, insert, update on public.product_reviews to service_role;

create or replace function public.product_review_summaries(p_product_ids uuid[])
returns table (product_id uuid, rating_average numeric, review_count bigint)
language sql
stable
set search_path = ''
as $$
  select review.product_id, round(avg(review.rating), 1), count(*)
  from public.product_reviews review
  join public.products product on product.id = review.product_id
  where review.product_id = any(p_product_ids) and product.is_active
  group by review.product_id
$$;

revoke all on function public.product_review_summaries(uuid[]) from public, anon, authenticated;
grant execute on function public.product_review_summaries(uuid[]) to service_role;

commit;
