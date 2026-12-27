-- ====================================================================
-- NGOConnect — Migration: Message Moderation, Reports & Read-Only Lock
-- Run after 20261225_chat_access_control.sql in Supabase SQL Editor.
-- ====================================================================

-- 1. Lock messages INSERT when campaign is completed or cancelled (read-only)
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

-- 2. Immutable message reports table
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

alter table public.message_reports enable row level security;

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

-- 3. Append-only moderation events audit log (readable by service_role/admin only)
create table if not exists public.moderation_events (
  id uuid default gen_random_uuid() primary key,
  campaign_id uuid references public.campaigns(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  rule text not null,
  category text not null check (category in ('contact_info', 'safety_violation')),
  content_snapshot text not null check (char_length(content_snapshot) <= 1000),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.moderation_events enable row level security;

drop policy if exists "Allow logging own moderation events" on public.moderation_events;
create policy "Allow logging own moderation events" on public.moderation_events for insert
  with check (
    auth.uid() = user_id
    and public.is_campaign_member(campaign_id, auth.uid())
  );
