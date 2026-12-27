-- ====================================================================
-- NGOConnect — Complete Supabase Database Schema & Setup
-- Clean streets. Real people. Real impact.
-- ====================================================================

-- 1. Enable Required Extensions
create extension if not exists "uuid-ossp";

-- 2. Custom Enum Types
do $$ begin
  create type campaign_status as enum ('live', 'scheduled', 'full', 'completed', 'cancelled');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type user_rank as enum ('seedling', 'sprout', 'cleaner', 'guardian', 'champion', 'legend');
exception
  when duplicate_object then null;
end $$;

-- 3. Profiles Table (Public volunteer profile — NO private contact info)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  username text unique not null,
  avatar_url text,
  city text default 'Chennai',
  bio text,
  xp integer default 0,
  rank user_rank default 'seedling',
  interests text[] default '{}',
  campaigns_joined integer default 0,
  campaigns_hosted integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3b. Private User Contact Table (Strictly owner-only via RLS)
create table if not exists public.user_private (
  id uuid references auth.users on delete cascade primary key,
  email text,
  phone text,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Campaigns Table
create table if not exists public.campaigns (
  id uuid default gen_random_uuid() primary key,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  description text,
  photo_urls text[] default '{}',
  location_name text not null,
  lat double precision not null,
  lng double precision not null,
  scheduled_at timestamp with time zone not null,
  members_needed integer not null default 10,
  status campaign_status default 'live' not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  completed_at timestamp with time zone
);

-- 5. Campaign Members Table (Squad Joiners)
create table if not exists public.campaign_members (
  id uuid default gen_random_uuid() primary key,
  campaign_id uuid references public.campaigns(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  joined_at timestamp with time zone default timezone('utc'::text, now()) not null,
  consent_accepted boolean default true not null,
  unique(campaign_id, user_id)
);

-- 6. Squad Group Chat Messages
create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  campaign_id uuid references public.campaigns(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  content text,
  photo_url text,
  pinned boolean default false not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6b. Message Reports (Immutable safety reports from squad members)
create table if not exists public.message_reports (
  id uuid default gen_random_uuid() primary key,
  message_id uuid references public.messages(id) on delete cascade not null,
  campaign_id uuid references public.campaigns(id) on delete cascade not null,
  reporter_id uuid references public.profiles(id) on delete cascade not null,
  reported_user_id uuid references public.profiles(id) on delete cascade not null,
  reason text not null check (reason in ('inappropriate', 'harassment', 'grooming', 'contact_sharing', 'spam', 'other')),
  details text check (details is null or char_length(details) <= 500),
  status text default 'open' not null check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(message_id, reporter_id)
);

-- 6c. Moderation Events (Append-only audit log for blocked messages)
create table if not exists public.moderation_events (
  id uuid default gen_random_uuid() primary key,
  campaign_id uuid references public.campaigns(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  rule text not null,
  category text not null check (category in ('contact_info', 'safety_violation')),
  content_snapshot text not null check (char_length(content_snapshot) <= 1000),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6d. Moderators (Admin-granted only via SQL Editor / service role)
create table if not exists public.moderators (
  user_id uuid references auth.users on delete cascade primary key,
  granted_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 7. Campaign Results (Before / After / Team Photos)
create table if not exists public.campaign_results (
  id uuid default gen_random_uuid() primary key,
  campaign_id uuid references public.campaigns(id) on delete cascade not null unique,
  before_photo_urls text[] default '{}',
  after_photo_urls text[] default '{}',
  team_photo_url text,
  note text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 8. Badges Table
create table if not exists public.badges (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  badge_type text not null,
  earned_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 9. XP Audit Events Table
create table if not exists public.xp_events (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  amount integer not null,
  reason text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 10. Notifications Table
create table if not exists public.notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  body text not null,
  campaign_id uuid references public.campaigns(id) on delete set null,
  read boolean default false not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ====================================================================
-- AUTOMATED FUNCTIONS & TRIGGERS
-- ====================================================================

-- Atomic XP Increment & Automatic Rank Promotion
create or replace function public.increment_xp(user_id uuid, amount integer)
returns void as $$
declare
  curr_xp integer;
  new_rank user_rank;
begin
  update public.profiles
  set xp = xp + amount
  where id = user_id
  returning xp into curr_xp;

  if curr_xp >= 3000 then
    new_rank := 'legend';
  elsif curr_xp >= 1500 then
    new_rank := 'champion';
  elsif curr_xp >= 700 then
    new_rank := 'guardian';
  elsif curr_xp >= 300 then
    new_rank := 'cleaner';
  elsif curr_xp >= 100 then
    new_rank := 'sprout';
  else
    new_rank := 'seedling';
  end if;

  update public.profiles
  set rank = new_rank
  where id = user_id;
end;
$$ language plpgsql security definer;

-- Trigger: When a user joins a campaign, increment their joined counter
create or replace function public.handle_new_campaign_member()
returns trigger as $$
declare
  total_members integer;
  required_members integer;
begin
  -- Increment campaigns_joined
  update public.profiles
  set campaigns_joined = campaigns_joined + 1
  where id = new.user_id;

  -- Check if campaign threshold reached
  select count(*), c.members_needed
  into total_members, required_members
  from public.campaign_members cm
  join public.campaigns c on c.id = cm.campaign_id
  where cm.campaign_id = new.campaign_id
  group by c.members_needed;

  if total_members >= required_members then
    update public.campaigns
    set status = 'full'
    where id = new.campaign_id and status in ('live', 'scheduled');
  end if;

  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_campaign_member_added on public.campaign_members;
create trigger on_campaign_member_added
  after insert on public.campaign_members
  for each row execute procedure public.handle_new_campaign_member();

-- Trigger: Auto-provision public profile + private contact row on Auth User signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, username, city, rank, xp)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(coalesce(new.email, 'volunteer'), '@', 1)),
    'volunteer_' || substr(new.id::text, 1, 6),
    'Chennai',
    'seedling',
    0
  )
  on conflict (id) do nothing;

  insert into public.user_private (id, email, phone)
  values (new.id, new.email, new.phone)
  on conflict (id) do update
    set email = excluded.email,
        phone = coalesce(excluded.phone, public.user_private.phone),
        updated_at = timezone('utc'::text, now());

  return new;
end;
$$ language plpgsql security definer set search_path = '';

-- Helper: Check if a user belongs to a campaign (member or creator)
create or replace function public.is_campaign_member(p_campaign_id uuid, p_user_id uuid)
returns boolean as $$
  select exists (
    select 1
    from public.campaign_members cm
    where cm.campaign_id = p_campaign_id
      and cm.user_id = p_user_id
  )
  or exists (
    select 1
    from public.campaigns c
    where c.id = p_campaign_id
      and c.creator_id = p_user_id
  );
$$ language sql stable security definer set search_path = '';

revoke all on function public.is_campaign_member(uuid, uuid) from public;
grant execute on function public.is_campaign_member(uuid, uuid) to authenticated;

-- Trigger: Only allow pinning changes on message updates (prevent tampering)
create or replace function public.prevent_message_content_tamper()
returns trigger as $$
begin
  if new.id is distinct from old.id
    or new.campaign_id is distinct from old.campaign_id
    or new.user_id is distinct from old.user_id
    or new.content is distinct from old.content
    or new.photo_url is distinct from old.photo_url
    or new.created_at is distinct from old.created_at
  then
    raise exception 'Only the pinned flag may be updated on messages';
  end if;
  return new;
end;
$$ language plpgsql set search_path = '';

drop trigger if exists on_message_before_update on public.messages;
create trigger on_message_before_update
  before update on public.messages
  for each row execute procedure public.prevent_message_content_tamper();

-- Helper: Check if a user is a moderator
create or replace function public.is_moderator(p_user_id uuid)
returns boolean as $$
  select exists (
    select 1 from public.moderators m where m.user_id = p_user_id
  );
$$ language sql stable security definer set search_path = '';

revoke all on function public.is_moderator(uuid) from public;
grant execute on function public.is_moderator(uuid) to authenticated;

-- Trigger: Only allow status updates on message reports
create or replace function public.prevent_report_tamper()
returns trigger as $$
begin
  if new.id is distinct from old.id
    or new.message_id is distinct from old.message_id
    or new.campaign_id is distinct from old.campaign_id
    or new.reporter_id is distinct from old.reporter_id
    or new.reported_user_id is distinct from old.reported_user_id
    or new.reason is distinct from old.reason
    or new.details is distinct from old.details
    or new.created_at is distinct from old.created_at
  then
    raise exception 'Only the status field may be updated on message reports';
  end if;
  return new;
end;
$$ language plpgsql set search_path = '';

drop trigger if exists on_message_report_before_update on public.message_reports;
create trigger on_message_report_before_update
  before update on public.message_reports
  for each row execute procedure public.prevent_report_tamper();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ====================================================================
-- REALTIME REPLICATION (WebSockets)
-- ====================================================================
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when others then null;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.campaigns;
exception when others then null;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.campaign_members;
exception when others then null;
end $$;

-- ====================================================================
-- ROW LEVEL SECURITY (RLS)
-- ====================================================================
alter table public.profiles enable row level security;
alter table public.user_private enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_members enable row level security;
alter table public.messages enable row level security;
alter table public.message_reports enable row level security;
alter table public.moderation_events enable row level security;
alter table public.moderators enable row level security;
alter table public.campaign_results enable row level security;
alter table public.badges enable row level security;
alter table public.xp_events enable row level security;
alter table public.notifications enable row level security;

-- Profiles Policies (public volunteer fields only; no email/phone)
drop policy if exists "Allow read access to all" on public.profiles;
create policy "Allow read access to all" on public.profiles for select using (true);

drop policy if exists "Allow user to update own profile" on public.profiles;
create policy "Allow user to update own profile" on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Allow user to insert own profile" on public.profiles;
create policy "Allow user to insert own profile" on public.profiles for insert
  with check (auth.uid() = id);

-- Private User Contact Policies (strictly owner-only)
drop policy if exists "Owner can read own private profile" on public.user_private;
create policy "Owner can read own private profile" on public.user_private for select
  using (auth.uid() = id);

drop policy if exists "Owner can insert own private profile" on public.user_private;
create policy "Owner can insert own private profile" on public.user_private for insert
  with check (auth.uid() = id);

drop policy if exists "Owner can update own private profile" on public.user_private;
create policy "Owner can update own private profile" on public.user_private for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Campaigns Policies
drop policy if exists "Allow read access to campaigns" on public.campaigns;
create policy "Allow read access to campaigns" on public.campaigns for select using (true);

drop policy if exists "Allow authenticated users to create campaigns" on public.campaigns;
create policy "Allow authenticated users to create campaigns" on public.campaigns for insert
  with check (auth.uid() = creator_id);

drop policy if exists "Allow creator to update campaign" on public.campaigns;
create policy "Allow creator to update campaign" on public.campaigns for update
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

-- Campaign Members Policies
drop policy if exists "Allow read campaign members" on public.campaign_members;
create policy "Allow read campaign members" on public.campaign_members for select using (true);

drop policy if exists "Allow authenticated users to join" on public.campaign_members;
create policy "Allow authenticated users to join" on public.campaign_members for insert
  with check (auth.uid() = user_id and consent_accepted = true);

-- Messages Policies (strict squad membership + no impersonation + no client pinning/photos)
-- Note: Once SUPABASE_SERVICE_ROLE_KEY is configured on the server, you can drop the
-- INSERT policy below so only POST /api/chat/send can insert messages.
drop policy if exists "Allow read messages in campaign" on public.messages;
create policy "Allow read messages in campaign" on public.messages for select
  using (auth.uid() is not null and (public.is_campaign_member(campaign_id, auth.uid()) or public.is_moderator(auth.uid())));

drop policy if exists "Allow members to send messages" on public.messages;
create policy "Allow members to send messages" on public.messages for insert
  with check (
    auth.uid() = user_id
    and public.is_campaign_member(campaign_id, auth.uid())
    and pinned = false
    and photo_url is null
    and char_length(btrim(coalesce(content, ''))) between 1 and 1000
    and exists (
      select 1 from public.campaigns c
      where c.id = campaign_id and c.status not in ('completed', 'cancelled')
    )
  );

drop policy if exists "Allow creator to pin messages" on public.messages;
create policy "Allow creator to pin messages" on public.messages for update
  using (
    exists (
      select 1 from public.campaigns c
      where c.id = campaign_id and c.creator_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.campaigns c
      where c.id = campaign_id and c.creator_id = auth.uid()
    )
  );

-- Message Reports Policies (members report; reporters see own reports; immutable)
drop policy if exists "Allow members to report messages" on public.message_reports;
create policy "Allow members to report messages" on public.message_reports for insert
  with check (
    auth.uid() = reporter_id
    and reported_user_id <> auth.uid()
    and status = 'open'
    and public.is_campaign_member(campaign_id, auth.uid())
  );

drop policy if exists "Allow reporter to read own reports" on public.message_reports;
create policy "Allow reporter to read own reports" on public.message_reports for select
  using (auth.uid() = reporter_id);

-- Moderation Events Policies (insert-only audit log; readable by moderators/service role)
drop policy if exists "Allow logging own moderation events" on public.moderation_events;
create policy "Allow logging own moderation events" on public.moderation_events for insert
  with check (
    auth.uid() = user_id
    and public.is_campaign_member(campaign_id, auth.uid())
  );

drop policy if exists "Moderators can read moderation events" on public.moderation_events;
create policy "Moderators can read moderation events" on public.moderation_events for select
  using (auth.uid() is not null and public.is_moderator(auth.uid()));

-- Moderators Policies (self-check only; grant via SQL Editor / service role)
drop policy if exists "User can check own moderator status" on public.moderators;
create policy "User can check own moderator status" on public.moderators for select
  using (auth.uid() = user_id);

drop policy if exists "Moderators can read all reports" on public.message_reports;
create policy "Moderators can read all reports" on public.message_reports for select
  using (auth.uid() is not null and public.is_moderator(auth.uid()));

drop policy if exists "Moderators can update report status" on public.message_reports;
create policy "Moderators can update report status" on public.message_reports for update
  using (auth.uid() is not null and public.is_moderator(auth.uid()))
  with check (auth.uid() is not null and public.is_moderator(auth.uid()));

-- Campaign Results Policies
drop policy if exists "Allow read results" on public.campaign_results;
create policy "Allow read results" on public.campaign_results for select using (true);

drop policy if exists "Allow members to post results" on public.campaign_results;
create policy "Allow members to post results" on public.campaign_results for insert
  with check (auth.uid() is not null and public.is_campaign_member(campaign_id, auth.uid()));

-- Badges & XP Events Policies
drop policy if exists "Allow read badges" on public.badges;
create policy "Allow read badges" on public.badges for select using (true);

drop policy if exists "Allow read xp events" on public.xp_events;
create policy "Allow read xp events" on public.xp_events for select using (auth.uid() = user_id);

drop policy if exists "Allow insert xp events" on public.xp_events;
create policy "Allow insert xp events" on public.xp_events for insert
  with check (auth.uid() = user_id);

-- Notifications Policies (strictly owner-only)
drop policy if exists "Allow read own notifications" on public.notifications;
create policy "Allow read own notifications" on public.notifications for select
  using (auth.uid() = user_id);

drop policy if exists "Allow update own notifications" on public.notifications;
create policy "Allow update own notifications" on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ====================================================================
-- STORAGE BUCKET: 'media'
-- ====================================================================
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists "Public Access to Media" on storage.objects;
create policy "Public Access to Media" on storage.objects for select using (bucket_id = 'media');

drop policy if exists "Authenticated users can upload to media" on storage.objects;
create policy "Authenticated users can upload to media" on storage.objects for insert with check (bucket_id = 'media' and auth.role() = 'authenticated');

drop policy if exists "Users can update their media" on storage.objects;
create policy "Users can update their media" on storage.objects for update using (bucket_id = 'media' and auth.uid() = owner);
