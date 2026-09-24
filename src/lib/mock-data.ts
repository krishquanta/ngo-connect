import { Campaign, Profile, Message, CampaignResult, Badge } from './types'

export const DEMO_USER: Profile = {
  id: 'usr_demo_asif',
  email: 'asif@ngoconnect.org',
  phone: '+919876543210',
  name: 'Mohammed Asif',
  username: 'asif_cleaner',
  avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  city: 'Chennai',
  bio: 'Passionate about keeping Chennai beaches and streets clean! 🌊🌱',
  xp: 780,
  rank: 'guardian',
  interests: ['beach', 'roads', 'neighbourhood'],
  campaigns_joined: 8,
  campaigns_hosted: 3,
  created_at: '2026-08-01T10:00:00Z',
}

export const DEMO_PROFILES: Profile[] = [
  DEMO_USER,
  {
    id: 'usr_priya',
    phone: '+919876543211',
    name: 'Priya Sundaram',
    username: 'priya_eco',
    avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    city: 'Chennai',
    bio: 'Green activist & weekend volunteer',
    xp: 2150,
    rank: 'champion',
    interests: ['beach', 'parks'],
    campaigns_joined: 22,
    campaigns_hosted: 9,
    created_at: '2026-07-15T08:00:00Z',
  },
  {
    id: 'usr_karthik',
    phone: '+919876543212',
    name: 'Karthik Raja',
    username: 'karthik_r',
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    city: 'Chennai',
    bio: 'Let’s make our streets plastic free!',
    xp: 1420,
    rank: 'guardian',
    interests: ['roads', 'waterways'],
    campaigns_joined: 14,
    campaigns_hosted: 4,
    created_at: '2026-08-10T12:00:00Z',
  },
  {
    id: 'usr_ananya',
    phone: '+919876543213',
    name: 'Ananya Sharma',
    username: 'ananya_earth',
    avatar_url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80',
    city: 'Chennai',
    bio: 'Tree hugger & ocean lover 🌊',
    xp: 950,
    rank: 'guardian',
    interests: ['beach', 'animals'],
    campaigns_joined: 9,
    campaigns_hosted: 2,
    created_at: '2026-08-20T14:00:00Z',
  },
  {
    id: 'usr_vijay',
    phone: '+919876543214',
    name: 'Vijay Kumar',
    username: 'vijay_k',
    avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    city: 'Chennai',
    bio: 'Running for clean neighbourhoods',
    xp: 410,
    rank: 'cleaner',
    interests: ['neighbourhood', 'parks'],
    campaigns_joined: 4,
    campaigns_hosted: 1,
    created_at: '2026-09-01T09:00:00Z',
  }
]

export const INITIAL_CAMPAIGNS: Campaign[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    creator_id: '00000000-0000-0000-0000-000000000001',
    title: 'Marina Beach Service Road Clean-up',
    description: 'Walking past Marina Beach lighthouse and noticed lots of discarded plastics and bottles. Let us assemble near the lighthouse gate and clear this entire stretch before evening!',
    photo_urls: [
      'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=800&auto=format&fit=crop&q=80'
    ],
    location_name: 'Marina Beach Service Rd, near Light House, Chennai',
    lat: 13.0399,
    lng: 80.2798,
    scheduled_at: new Date(Date.now() + 1000 * 60 * 60 * 18).toISOString(), // Tomorrow morning
    members_needed: 10,
    status: 'live',
    created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    completed_at: null,
    creator: DEMO_PROFILES[1],
    member_count: 8,
    is_member: false,
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    creator_id: '00000000-0000-0000-0000-000000000001',
    title: 'Besant Nagar Promenade Dawn Sweep',
    description: 'Target reached! 10 volunteers have joined. We are meeting near Schmidt Memorial. Gloves and recycling bags will be distributed. Group discussion active!',
    photo_urls: [
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80'
    ],
    location_name: 'Besant Nagar Beach, Schmidt Memorial, Chennai',
    lat: 13.0003,
    lng: 80.2667,
    scheduled_at: new Date(Date.now() + 1000 * 60 * 60 * 12).toISOString(),
    members_needed: 10,
    status: 'full',
    created_at: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
    completed_at: null,
    creator: DEMO_PROFILES[1],
    member_count: 10,
    is_member: true,
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    creator_id: '00000000-0000-0000-0000-000000000001',
    title: 'Thiruvanmiyur Coastal Plastic Drive',
    description: 'High tide left debris along the beach street. Join us this Saturday 7 AM for a rapid 1-hour clean. Bringing cold refreshments and music!',
    photo_urls: [
      'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=800&auto=format&fit=crop&q=80'
    ],
    location_name: 'Thiruvanmiyur Beach, 4th Seaward Rd, Chennai',
    lat: 12.9830,
    lng: 80.2594,
    scheduled_at: new Date(Date.now() + 1000 * 60 * 60 * 48).toISOString(),
    members_needed: 15,
    status: 'scheduled',
    created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    completed_at: null,
    creator: DEMO_PROFILES[1],
    member_count: 6,
    is_member: false,
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    creator_id: '00000000-0000-0000-0000-000000000001',
    title: 'Kapaleeshwarar Temple Tank Perimeter',
    description: 'Post-festival cleaning drive of the tank walkways. Completed successfully by 12 volunteers!',
    photo_urls: [
      'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=800&auto=format&fit=crop&q=80'
    ],
    location_name: 'Mylapore Tank West Mada St, Chennai',
    lat: 13.0336,
    lng: 80.2697,
    scheduled_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    members_needed: 12,
    status: 'completed',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
    completed_at: new Date(Date.now() - 1000 * 60 * 60 * 20).toISOString(),
    creator: DEMO_PROFILES[1],
    member_count: 12,
    is_member: true,
  }
]

export const INITIAL_MESSAGES: Record<string, Message[]> = {
  '22222222-2222-2222-2222-222222222222': [
    {
      id: 'msg_1',
      campaign_id: '22222222-2222-2222-2222-222222222222',
      user_id: '00000000-0000-0000-0000-000000000001',
      content: 'Hey everyone! 🎉 We hit 10 volunteers! The group discussion is now active.',
      photo_url: null,
      created_at: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
      pinned: false,
      profile: DEMO_PROFILES[1],
    },
    {
      id: 'msg_2',
      campaign_id: '22222222-2222-2222-2222-222222222222',
      user_id: '00000000-0000-0000-0000-000000000001',
      content: '📍 Meetup Point: Right next to Schmidt Memorial landmark. Look for the green NGOConnect banner!',
      photo_url: null,
      created_at: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
      pinned: true,
      profile: DEMO_PROFILES[1],
    },
    {
      id: 'msg_3',
      campaign_id: '22222222-2222-2222-2222-222222222222',
      user_id: 'usr_demo_asif',
      content: 'Awesome! I am bringing 10 pairs of rubber work gloves and some fruit juices for after! 🧃🧤',
      photo_url: null,
      created_at: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
      pinned: false,
      profile: DEMO_USER,
    },
    {
      id: 'msg_4',
      campaign_id: '22222222-2222-2222-2222-222222222222',
      user_id: 'usr_karthik',
      content: 'Count me in! I arranged 15 heavy-duty compostable garbage bags from the local store.',
      photo_url: null,
      created_at: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
      pinned: false,
      profile: DEMO_PROFILES[2],
    }
  ]
}

export const INITIAL_RESULTS: Record<string, CampaignResult> = {
  '44444444-4444-4444-4444-444444444444': {
    id: 'res_mylapore',
    campaign_id: '44444444-4444-4444-4444-444444444444',
    before_photo_urls: [
      'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=800&auto=format&fit=crop&q=80'
    ],
    after_photo_urls: [
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80'
    ],
    team_photo_url: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&auto=format&fit=crop&q=80',
    note: 'Collected 14 large bags of trash in under 90 minutes. Big shoutout to all 12 legends who turned up at 6 AM!',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 20).toISOString(),
  }
}

export const DEMO_BADGES: Badge[] = [
  { id: 'b1', user_id: 'usr_demo_asif', badge_type: 'tide_turner', earned_at: '2026-08-15T00:00:00Z' },
  { id: 'b2', user_id: 'usr_demo_asif', badge_type: 'speed_joiner', earned_at: '2026-08-22T00:00:00Z' },
  { id: 'b3', user_id: 'usr_demo_asif', badge_type: 'first_campaign', earned_at: '2026-08-01T00:00:00Z' },
  { id: 'b4', user_id: 'usr_demo_asif', badge_type: 'road_warrior', earned_at: '2026-09-05T00:00:00Z' },
]
