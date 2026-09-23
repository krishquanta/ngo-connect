import { type UserRank } from './types'

export const RANKS: Record<UserRank, { label: string; emoji: string; minXP: number; color: string }> = {
  seedling:  { label: 'Seedling',  emoji: '🌱', minXP: 0,    color: '#6B8F71' },
  sprout:    { label: 'Sprout',    emoji: '🌿', minXP: 100,  color: '#6B8F71' },
  cleaner:   { label: 'Cleaner',   emoji: '🧹', minXP: 300,  color: '#C4714A' },
  guardian:  { label: 'Guardian',  emoji: '🛡️', minXP: 700,  color: '#C4714A' },
  champion:  { label: 'Champion',  emoji: '⭐', minXP: 1500, color: '#1A1A1A' },
  legend:    { label: 'Legend',    emoji: '🏆', minXP: 3000, color: '#1A1A1A' },
}

export const RANK_ORDER: UserRank[] = ['seedling', 'sprout', 'cleaner', 'guardian', 'champion', 'legend']

export function getRankFromXP(xp: number): UserRank {
  let rank: UserRank = 'seedling'
  for (const r of RANK_ORDER) {
    if (xp >= RANKS[r].minXP) rank = r
  }
  return rank
}

export function getNextRank(rank: UserRank): UserRank | null {
  const idx = RANK_ORDER.indexOf(rank)
  return idx < RANK_ORDER.length - 1 ? RANK_ORDER[idx + 1] : null
}

export function getXPToNextRank(xp: number, rank: UserRank): number {
  const next = getNextRank(rank)
  if (!next) return 0
  return RANKS[next].minXP - xp
}

export function getRankProgress(xp: number, rank: UserRank): number {
  const next = getNextRank(rank)
  if (!next) return 100
  const start = RANKS[rank].minXP
  const end = RANKS[next].minXP
  return Math.round(((xp - start) / (end - start)) * 100)
}

export const XP_EVENTS = {
  CREATE_CAMPAIGN: 30,
  JOIN_CAMPAIGN: 20,
  CAMPAIGN_COMPLETED: 50,
  UPLOAD_PHOTOS: 20,
  FIRST_CAMPAIGN: 100,
  RECRUIT_FRIEND: 30,
  WEEK_STREAK: 50,
}

export const BADGES = {
  tide_turner:   { label: 'Tide Turner',    emoji: '🌊', desc: 'Cleaned a beach' },
  road_warrior:  { label: 'Road Warrior',   emoji: '🛣️', desc: 'Cleaned 5 roads' },
  speed_joiner:  { label: 'Speed Joiner',   emoji: '⚡', desc: 'Joined within 1 min of posting' },
  campaign_king: { label: 'Campaign King',  emoji: '👑', desc: 'Hosted 10 campaigns' },
  team_builder:  { label: 'Team Builder',   emoji: '🤝', desc: 'Recruited 5 friends' },
  on_fire:       { label: 'On Fire',        emoji: '🔥', desc: '3 campaigns in 1 week' },
  og_cleaner:    { label: 'OG Cleaner',     emoji: '💎', desc: 'One of the first 100 users' },
  first_campaign:{ label: 'First Campaign', emoji: '🌟', desc: 'Completed your first campaign' },
}

export const INTEREST_TAGS = [
  { id: 'beach',       emoji: '🏖️', label: 'Beach Cleanup' },
  { id: 'parks',       emoji: '🌳', label: 'Parks & Trees' },
  { id: 'roads',       emoji: '🛣️', label: 'Roads & Streets' },
  { id: 'neighbourhood', emoji: '🏘️', label: 'Neighbourhood' },
  { id: 'waterways',  emoji: '🌊', label: 'Waterways' },
  { id: 'animals',    emoji: '🐾', label: 'Animal Welfare' },
]

export const STATUS_CONFIG = {
  live:      { label: 'LIVE',        emoji: '🔴', bg: 'bg-terracotta', text: 'text-white' },
  scheduled: { label: 'SCHEDULED',   emoji: '🕐', bg: 'bg-obsidian',   text: 'text-white' },
  full:      { label: 'GROUP FORMED',emoji: '✅', bg: 'bg-sage',       text: 'text-white' },
  completed: { label: 'COMPLETED',   emoji: '🏆', bg: 'bg-obsidian',   text: 'text-white' },
  cancelled: { label: 'CANCELLED',   emoji: '❌', bg: 'bg-stone',      text: 'text-obsidian' },
}
