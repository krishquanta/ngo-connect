-- ====================================================================
-- NGOConnect — Migration: Urgent Chat & Profile Access-Control Fixes
-- Run this against an existing Supabase project to apply RLS fixes.
-- ====================================================================

-- 1. Create owner-only private contact table & move email out of public.profiles
create table if not exists public.user_private (
  id uuid references auth.users on delete cascade primary key,
  email text,
  phone text,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.user_private enable row level security;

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

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'email'
  ) then
    insert into public.user_private (id, email)
    select id, email from public.profiles
    where email is not null
    on conflict (id) do update
      set email = excluded.email,
          updated_at = timezone('utc'::text, now());

    alter table public.profiles drop column email;
  end if;
end $$;

-- 2. Update new-user trigger to store email in public.user_private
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

-- 3. Membership helper (avoids RLS recursion; locked to authenticated callers)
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

-- 4. Prevent tampering with message content/author/campaign on UPDATE (pinning only)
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

-- 5. Tighten RLS policies
drop policy if exists "Allow user to update own profile" on public.profiles;
create policy "Allow user to update own profile" on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Allow authenticated users to create campaigns" on public.campaigns;
create policy "Allow authenticated users to create campaigns" on public.campaigns for insert
  with check (auth.uid() = creator_id);

drop policy if exists "Allow creator to update campaign" on public.campaigns;
create policy "Allow creator to update campaign" on public.campaigns for update
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

drop policy if exists "Allow authenticated users to join" on public.campaign_members;
create policy "Allow authenticated users to join" on public.campaign_members for insert
  with check (auth.uid() = user_id and consent_accepted = true);

-- Messages: members/creator only, no impersonation, no client pinning/photos.
-- Optional hardening: once SUPABASE_SERVICE_ROLE_KEY is configured server-side,
-- drop the INSERT policy below so only POST /api/chat/send can write messages.
drop policy if exists "Allow read messages in campaign" on public.messages;
create policy "Allow read messages in campaign" on public.messages for select
  using (auth.uid() is not null and public.is_campaign_member(campaign_id, auth.uid()));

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
      where c.id = campaign_id and c.status <> 'cancelled'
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

drop policy if exists "Allow members to post results" on public.campaign_results;
create policy "Allow members to post results" on public.campaign_results for insert
  with check (auth.uid() is not null and public.is_campaign_member(campaign_id, auth.uid()));

drop policy if exists "Allow insert xp events" on public.xp_events;
create policy "Allow insert xp events" on public.xp_events for insert
  with check (auth.uid() = user_id);

drop policy if exists "Allow read own notifications" on public.notifications;
create policy "Allow read own notifications" on public.notifications for select
  using (auth.uid() = user_id);

drop policy if exists "Allow update own notifications" on public.notifications;
create policy "Allow update own notifications" on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
