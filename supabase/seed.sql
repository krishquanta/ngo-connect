-- ====================================================================
-- NGOConnect — Initial Seed Data
-- ====================================================================

-- 1. Create a Seed Auth User & Profile (System Volunteer)
insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
) values (
  '00000000-0000-0000-0000-000000000000',
  '00000000-0000-0000-0000-000000000001',
  'authenticated',
  'authenticated',
  'volunteer@ngoconnect.org',
  '',
  now(),
  '{"provider":"email","providers":["email"]}',
  '{"name":"Priya Sundaram"}',
  now(),
  now()
) on conflict (id) do nothing;

insert into public.profiles (
  id,
  name,
  username,
  avatar_url,
  city,
  bio,
  xp,
  rank,
  interests,
  campaigns_joined,
  campaigns_hosted
) values (
  '00000000-0000-0000-0000-000000000001',
  'Priya Sundaram',
  'priya_eco',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'Chennai',
  'Ocean and coastal ecosystem volunteer',
  1450,
  'guardian',
  array['beach', 'parks', 'neighbourhood'],
  12,
  4
) on conflict (id) do nothing;

insert into public.user_private (id, email)
values ('00000000-0000-0000-0000-000000000001', 'volunteer@ngoconnect.org')
on conflict (id) do nothing;

-- 2. Initial Chennai Clean-up Campaigns
insert into public.campaigns (
  id,
  creator_id,
  title,
  description,
  photo_urls,
  location_name,
  lat,
  lng,
  scheduled_at,
  members_needed,
  status
) values
(
  '11111111-1111-1111-1111-111111111111',
  '00000000-0000-0000-0000-000000000001',
  'Marina Beach Service Road Clean-up',
  'Walking past Marina Beach lighthouse and noticed lots of discarded plastics and bottles. Let us assemble near the lighthouse gate and clear this entire stretch before evening!',
  array[
    'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=800&auto=format&fit=crop&q=80'
  ],
  'Marina Beach Service Rd, near Light House, Chennai',
  13.0399,
  80.2798,
  now() + interval '18 hours',
  10,
  'live'
),
(
  '22222222-2222-2222-2222-222222222222',
  '00000000-0000-0000-0000-000000000001',
  'Besant Nagar Promenade Dawn Sweep',
  'Target reached! 10 volunteers have joined. We are meeting near Schmidt Memorial. Gloves and recycling bags will be distributed. Group discussion active!',
  array['https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80'],
  'Besant Nagar Beach, Schmidt Memorial, Chennai',
  13.0003,
  80.2667,
  now() + interval '12 hours',
  10,
  'full'
),
(
  '33333333-3333-3333-3333-333333333333',
  '00000000-0000-0000-0000-000000000001',
  'Thiruvanmiyur Coastal Plastic Drive',
  'High tide left debris along the beach street. Join us this Saturday 7 AM for a rapid 1-hour clean. Bringing cold refreshments and music!',
  array['https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800&auto=format&fit=crop&q=80'],
  'Thiruvanmiyur Beach, 4th Seaward Rd, Chennai',
  12.9830,
  80.2594,
  now() + interval '48 hours',
  15,
  'scheduled'
),
(
  '44444444-4444-4444-4444-444444444444',
  '00000000-0000-0000-0000-000000000001',
  'Kapaleeshwarar Temple Tank Perimeter',
  'Post-festival cleaning drive of the tank walkways. Completed successfully by 12 volunteers!',
  array['https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=800&auto=format&fit=crop&q=80'],
  'Mylapore Tank West Mada St, Chennai',
  13.0336,
  80.2697,
  now() - interval '24 hours',
  12,
  'completed'
)
on conflict (id) do nothing;

-- 3. Initial Chat Message in Besant Nagar Drive
insert into public.messages (
  campaign_id,
  user_id,
  content,
  pinned
) values (
  '22222222-2222-2222-2222-222222222222',
  '00000000-0000-0000-0000-000000000001',
  '📍 Meetup Point: Schmidt Memorial Gate. Look for the green NGOConnect banner!',
  true
) on conflict do nothing;

-- 4. Initial Completed Result for Mylapore Drive
insert into public.campaign_results (
  campaign_id,
  before_photo_urls,
  after_photo_urls,
  team_photo_url,
  note
) values (
  '44444444-4444-4444-4444-444444444444',
  array['https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=800&auto=format&fit=crop&q=80'],
  array['https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80'],
  'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&auto=format&fit=crop&q=80',
  'Collected 14 large bags of trash in under 90 minutes. Big shoutout to all 12 legends who turned up!'
) on conflict (campaign_id) do nothing;
