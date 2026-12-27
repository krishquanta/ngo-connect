-- ====================================================================
-- NGOConnect — Migration: Moderator Roles & Safety Review Policies
-- Run after 20261225_chat_moderation_reports.sql in Supabase SQL Editor.
--
-- To grant moderator access to a trusted user, run in SQL Editor:
--   insert into public.moderators (user_id) values ('<USER_UUID>');
-- ====================================================================

create table if not exists public.moderators (
  user_id uuid references auth.users on delete cascade primary key,
  granted_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.moderators enable row level security;

-- Users may only check whether they themselves are a moderator.
-- No INSERT/UPDATE/DELETE policies exist so only SQL Editor / service role can grant roles.
drop policy if exists "User can check own moderator status" on public.moderators;
create policy "User can check own moderator status" on public.moderators for select
  using (auth.uid() = user_id);

create or replace function public.is_moderator(p_user_id uuid)
returns boolean as $$
  select exists (
    select 1 from public.moderators m where m.user_id = p_user_id
  );
$$ language sql stable security definer set search_path = '';

revoke all on function public.is_moderator(uuid) from public;
grant execute on function public.is_moderator(uuid) to authenticated;

-- Prevent moderators from altering report evidence fields (only status may change)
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

-- Moderator read/review policies
drop policy if exists "Moderators can read all reports" on public.message_reports;
create policy "Moderators can read all reports" on public.message_reports for select
  using (auth.uid() is not null and public.is_moderator(auth.uid()));

drop policy if exists "Moderators can update report status" on public.message_reports;
create policy "Moderators can update report status" on public.message_reports for update
  using (auth.uid() is not null and public.is_moderator(auth.uid()))
  with check (auth.uid() is not null and public.is_moderator(auth.uid()));

drop policy if exists "Moderators can read moderation events" on public.moderation_events;
create policy "Moderators can read moderation events" on public.moderation_events for select
  using (auth.uid() is not null and public.is_moderator(auth.uid()));

drop policy if exists "Moderators can read messages for review" on public.messages;
create policy "Moderators can read messages for review" on public.messages for select
  using (auth.uid() is not null and public.is_moderator(auth.uid()));
