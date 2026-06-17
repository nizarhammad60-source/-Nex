-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Contact messages table
create table if not exists contact_messages (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  email text not null,
  phone text,
  service text,
  message text not null,
  created_at timestamptz default now()
);

-- Booking requests table
create table if not exists booking_requests (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  email text not null,
  phone text not null,
  package text not null check (package in ('350', '420', '450')),
  project_type text,
  project_details text,
  budget text,
  timeline text,
  created_at timestamptz default now(),
  status text default 'new' check (status in ('new', 'contacted', 'in_progress', 'completed', 'cancelled'))
);

-- Referral partners table
create table if not exists referrals (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  email text not null,
  phone text not null,
  referral_code text unique default upper(substring(md5(random()::text), 1, 8)),
  total_referrals integer default 0,
  total_earnings numeric(10,2) default 0,
  created_at timestamptz default now(),
  status text default 'active' check (status in ('active', 'inactive'))
);

-- Marketers table
create table if not exists marketers (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  email text not null,
  phone text not null,
  city text,
  instagram text,
  tiktok text,
  other_platform text,
  audience_size text,
  marketer_code text unique default upper(substring(md5(random()::text), 1, 8)),
  created_at timestamptz default now(),
  status text default 'pending' check (status in ('pending', 'approved', 'rejected'))
);

-- Email subscribers table
create table if not exists subscribers (
  id uuid default uuid_generate_v4() primary key,
  email text unique not null,
  source text default 'website',
  created_at timestamptz default now()
);

-- Course enrollment requests table
create table if not exists course_enrollments (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  email text not null,
  phone text,
  course_name text not null,
  level text,
  created_at timestamptz default now(),
  status text default 'pending' check (status in ('pending', 'enrolled', 'completed'))
);

-- Enable Row Level Security
alter table contact_messages enable row level security;
alter table booking_requests enable row level security;
alter table referrals enable row level security;
alter table marketers enable row level security;
alter table subscribers enable row level security;
alter table course_enrollments enable row level security;

-- RLS Policies: allow anonymous inserts (public can submit forms)
create policy "Allow public insert" on contact_messages for insert with check (true);
create policy "Allow public insert" on booking_requests for insert with check (true);
create policy "Allow public insert" on referrals for insert with check (true);
create policy "Allow public insert" on marketers for insert with check (true);
create policy "Allow public insert" on subscribers for insert with check (true);
create policy "Allow public insert" on course_enrollments for insert with check (true);

-- Only authenticated users (admin) can read
create policy "Allow auth read" on contact_messages for select using (auth.role() = 'authenticated');
create policy "Allow auth read" on booking_requests for select using (auth.role() = 'authenticated');
create policy "Allow auth read" on referrals for select using (auth.role() = 'authenticated');
create policy "Allow auth read" on marketers for select using (auth.role() = 'authenticated');
create policy "Allow auth read" on subscribers for select using (auth.role() = 'authenticated');
create policy "Allow auth read" on course_enrollments for select using (auth.role() = 'authenticated');
