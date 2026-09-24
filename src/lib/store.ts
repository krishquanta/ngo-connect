import { create } from 'zustand'
import { Campaign, Profile, Message, CampaignResult, Badge } from './types'
import {
  DEMO_USER,
  DEMO_PROFILES,
  INITIAL_CAMPAIGNS,
  INITIAL_MESSAGES,
  INITIAL_RESULTS,
  DEMO_BADGES
} from './mock-data'
import { getRankFromXP } from './constants'

interface NGOState {
  currentUser: Profile
  campaigns: Campaign[]
  messages: Record<string, Message[]>
  results: Record<string, CampaignResult>
  badges: Badge[]

  // Actions
  joinCampaign: (campaignId: string) => void
  addCampaign: (campaign: Campaign) => void
  sendMessage: (campaignId: string, content: string) => void
  completeCampaign: (campaignId: string, result: Omit<CampaignResult, 'id' | 'created_at'>) => void
  addXP: (amount: number) => void
  updateProfile: (updates: Partial<Profile>) => void
}

export const useNGOStore = create<NGOState>((set, get) => ({
  currentUser: DEMO_USER,
  campaigns: INITIAL_CAMPAIGNS,
  messages: INITIAL_MESSAGES,
  results: INITIAL_RESULTS,
  badges: DEMO_BADGES,

  joinCampaign: (campaignId: string) => {
    const { campaigns, currentUser } = get()
    const updated = campaigns.map((c) => {
      if (c.id === campaignId) {
        const newCount = (c.member_count || 0) + 1
        const isFull = newCount >= c.members_needed
        return {
          ...c,
          member_count: newCount,
          is_member: true,
          status: isFull ? ('full' as const) : c.status,
        }
      }
      return c
    })

    // Award XP
    get().addXP(20)

    set({
      campaigns: updated,
      currentUser: {
        ...currentUser,
        campaigns_joined: currentUser.campaigns_joined + 1,
      },
    })
  },

  addCampaign: (campaign: Campaign) => {
    set((state) => ({
      campaigns: [campaign, ...state.campaigns],
      currentUser: {
        ...state.currentUser,
        campaigns_hosted: state.currentUser.campaigns_hosted + 1,
      },
    }))
    get().addXP(30)
  },

  sendMessage: (campaignId: string, content: string) => {
    const { currentUser, messages } = get()
    const newMsg: Message = {
      id: 'msg_' + Date.now(),
      campaign_id: campaignId,
      user_id: currentUser.id,
      content,
      photo_url: null,
      created_at: new Date().toISOString(),
      pinned: false,
      profile: currentUser,
    }
    const campMsgs = messages[campaignId] || []
    set({
      messages: {
        ...messages,
        [campaignId]: [...campMsgs, newMsg],
      },
    })
  },

  completeCampaign: (campaignId: string, resultData) => {
    const { campaigns, results } = get()
    const updated = campaigns.map((c) =>
      c.id === campaignId
        ? { ...c, status: 'completed' as const, completed_at: new Date().toISOString() }
        : c
    )
    const newResult: CampaignResult = {
      id: 'res_' + Date.now(),
      campaign_id: campaignId,
      before_photo_urls: resultData.before_photo_urls,
      after_photo_urls: resultData.after_photo_urls,
      team_photo_url: resultData.team_photo_url,
      note: resultData.note,
      created_at: new Date().toISOString(),
    }
    set({
      campaigns: updated,
      results: {
        ...results,
        [campaignId]: newResult,
      },
    })
    get().addXP(70)
  },

  addXP: (amount: number) => {
    const { currentUser } = get()
    const newXP = (currentUser.xp || 0) + amount
    const newRank = getRankFromXP(newXP)
    set({
      currentUser: {
        ...currentUser,
        xp: newXP,
        rank: newRank,
      },
    })
  },

  updateProfile: (updates: Partial<Profile>) => {
    set((state) => ({
      currentUser: {
        ...state.currentUser,
        ...updates,
      },
    }))
  },
}))
