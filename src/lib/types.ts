export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type CampaignStatus = 'live' | 'scheduled' | 'full' | 'completed' | 'cancelled'

export type UserRank = 'seedling' | 'sprout' | 'cleaner' | 'guardian' | 'champion' | 'legend'

export type BadgeType =
  | 'tide_turner'
  | 'road_warrior'
  | 'speed_joiner'
  | 'campaign_king'
  | 'team_builder'
  | 'on_fire'
  | 'og_cleaner'
  | 'first_campaign'

export interface Profile {
  id: string
  email?: string | null
  phone?: string | null
  name: string
  username: string
  avatar_url: string | null
  city: string | null
  bio: string | null
  xp: number
  rank: UserRank
  interests: string[]
  campaigns_joined: number
  campaigns_hosted: number
  created_at: string
}

export interface Campaign {
  id: string
  creator_id: string
  title: string
  description: string | null
  photo_urls: string[]
  location_name: string
  lat: number
  lng: number
  scheduled_at: string
  members_needed: number
  status: CampaignStatus
  created_at: string
  completed_at: string | null
  creator?: Profile
  member_count?: number
  is_member?: boolean
}

export interface CampaignMember {
  id: string
  campaign_id: string
  user_id: string
  joined_at: string
  consent_accepted: boolean
  profile?: Profile
}

export interface Message {
  id: string
  campaign_id: string
  user_id: string
  content: string | null
  photo_url: string | null
  created_at: string
  pinned: boolean
  profile?: Profile
}

export interface CampaignResult {
  id: string
  campaign_id: string
  before_photo_urls: string[]
  after_photo_urls: string[]
  team_photo_url: string | null
  note: string | null
  created_at: string
}

export interface Badge {
  id: string
  user_id: string
  badge_type: BadgeType
  earned_at: string
}

export interface XPEvent {
  id: string
  user_id: string
  amount: number
  reason: string
  created_at: string
}

export interface Notification {
  id: string
  user_id: string
  title: string
  body: string
  campaign_id: string | null
  read: boolean
  created_at: string
}
