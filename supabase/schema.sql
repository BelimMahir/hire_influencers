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
  qr_code_url text not null default '',
  ad_code text not null default '',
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
alter table public.influencers add column if not exists qr_code_url text not null default '';
alter table public.influencers add column if not exists ad_code text not null default '';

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

-- Public storage bucket for uploaded influencer videos (50 MB max per file)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'influencer-videos',
  'influencer-videos',
  true,
  52428800,
  array['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska', 'video/mpeg']
)
on conflict (id) do update
set public = true,
    file_size_limit = 52428800;

drop policy if exists "Public read influencer-videos" on storage.objects;
create policy "Public read influencer-videos"
  on storage.objects for select
  using (bucket_id = 'influencer-videos');

drop policy if exists "Public upload influencer-videos" on storage.objects;
create policy "Public upload influencer-videos"
  on storage.objects for insert
  with check (bucket_id = 'influencer-videos');

drop policy if exists "Public update influencer-videos" on storage.objects;
create policy "Public update influencer-videos"
  on storage.objects for update
  using (bucket_id = 'influencer-videos')
  with check (bucket_id = 'influencer-videos');

drop policy if exists "Public delete influencer-videos" on storage.objects;
create policy "Public delete influencer-videos"
  on storage.objects for delete
  using (bucket_id = 'influencer-videos');

-- Public storage bucket for payment QR code images (10 MB max per file)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-qr-codes',
  'payment-qr-codes',
  true,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = true,
    file_size_limit = 10485760;

drop policy if exists "Public read payment-qr-codes" on storage.objects;
create policy "Public read payment-qr-codes"
  on storage.objects for select
  using (bucket_id = 'payment-qr-codes');

drop policy if exists "Public upload payment-qr-codes" on storage.objects;
create policy "Public upload payment-qr-codes"
  on storage.objects for insert
  with check (bucket_id = 'payment-qr-codes');

drop policy if exists "Public update payment-qr-codes" on storage.objects;
create policy "Public update payment-qr-codes"
  on storage.objects for update
  using (bucket_id = 'payment-qr-codes')
  with check (bucket_id = 'payment-qr-codes');

drop policy if exists "Public delete payment-qr-codes" on storage.objects;
create policy "Public delete payment-qr-codes"
  on storage.objects for delete
  using (bucket_id = 'payment-qr-codes');

-- Workspace Edit PIN settings (allows synced View-Only / Admin Edit PIN across desktops)
create table if not exists public.workspace_settings (
  id text primary key,
  edit_pin text not null default '1234',
  updated_at bigint not null
);

alter table public.workspace_settings disable row level security;
grant all on table public.workspace_settings to anon, authenticated, service_role;

