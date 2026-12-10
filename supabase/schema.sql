-- Run this entire script in Supabase Dashboard -> SQL Editor

create table if not exists public.influencers (
  id text primary key,
  company_id text not null,
  name text not null,
  category text not null default 'Lifestyle',
  instagram_id text not null,
  phone text not null default '',
  price numeric not null default 0,
  reels_count integer not null default 0,
  posts_count integer not null default 0,
  reel_link text not null default '',
  video_download_url text not null default '',
  status text not null default 'Active',
  payment_status text not null default 'Pending',
  campaign_name text not null default '',
  notes text not null default '',
  mode_of_payment text not null default '',
  post_date text not null default '',
  day_passed text not null default '',
  followers text not null default '',
  invoice text not null default '',
  bank_name text not null default '',
  ifsc_code text not null default '',
  account_number text not null default '',
  full_name text not null default '',
  coupon_code text not null default '',
  created_at bigint not null,
  updated_at bigint not null
);

-- Ensure extended CSV columns exist even if the table was created from an earlier version
alter table public.influencers add column if not exists mode_of_payment text not null default '';
alter table public.influencers add column if not exists post_date text not null default '';
alter table public.influencers add column if not exists day_passed text not null default '';
alter table public.influencers add column if not exists followers text not null default '';
alter table public.influencers add column if not exists invoice text not null default '';
alter table public.influencers add column if not exists bank_name text not null default '';
alter table public.influencers add column if not exists ifsc_code text not null default '';
alter table public.influencers add column if not exists account_number text not null default '';
alter table public.influencers add column if not exists full_name text not null default '';
alter table public.influencers add column if not exists coupon_code text not null default '';

create index if not exists idx_influencers_company_id on public.influencers (company_id);
create index if not exists idx_influencers_created_at on public.influencers (created_at desc);

create table if not exists public.campaigns (
  id text primary key,
  company_id text not null,
  title text not null,
  budget numeric not null default 0,
  target_reels integer not null default 0,
  status text not null default 'Active',
  start_date text not null default '',
  created_at bigint not null,
  updated_at bigint not null
);

create index if not exists idx_campaigns_company_id on public.campaigns (company_id);
create index if not exists idx_campaigns_created_at on public.campaigns (created_at desc);

-- Allow Netlify / browser anon key & server key to read and write these workspace tables
alter table public.influencers disable row level security;
alter table public.campaigns disable row level security;

grant usage on schema public to anon, authenticated, service_role;
grant all on table public.influencers to anon, authenticated, service_role;
grant all on table public.campaigns to anon, authenticated, service_role;
