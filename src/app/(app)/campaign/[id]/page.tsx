'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { MapPin, Calendar, Users, Share2, MessageCircle, ArrowLeft } from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import { AvatarGroup } from '@/components/ui/Avatar'
import Avatar from '@/components/ui/Avatar'
import Button from '@/components/ui/Button'
import ConsentModal from '@/components/campaign/ConsentModal'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { useAuth } from '@/lib/auth-context'
import { formatCampaignTime, formatRelativeTime } from '@/lib/utils'
import { showXPToast } from '@/components/gamification/XPToast'
import { XP_EVENTS } from '@/lib/constants'
import type { Campaign, CampaignMember, Profile } from '@/lib/types'
import { useNGOStore } from '@/lib/store'
import toast from 'react-hot-toast'

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80'

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { user, refreshProfile } = useAuth()
  const initialStoreCamp = useNGOStore((s) => s.campaigns.find(c => c.id === id) || null)

  const [remoteCampaign, setRemoteCampaign] = useState<Campaign | null>(null)
  const [members, setMembers] = useState<(CampaignMember & { profile: Profile })[]>([])
  const [loading, setLoading] = useState(!initialStoreCamp && isSupabaseConfigured)
  const [joinLoading, setJoinLoading] = useState(false)
  const [showConsent, setShowConsent] = useState(false)
  const [remoteIsMember, setRemoteIsMember] = useState<boolean | null>(null)
  const [activePhotoIdx, setActivePhotoIdx] = useState(0)

  const campaign = remoteCampaign ?? initialStoreCamp
  const isMember = remoteIsMember ?? Boolean(initialStoreCamp?.is_member)

  const setCampaign: React.Dispatch<React.SetStateAction<Campaign | null>> = (updater) => {
    setRemoteCampaign((prev) => {
      const base = prev ?? initialStoreCamp
      return typeof updater === 'function' ? updater(base) : updater
    })
  }
  const setIsMember = (val: boolean) => setRemoteIsMember(val)

  useEffect(() => {
    if (!isSupabaseConfigured) return

    let active = true
    const fetchData = async () => {
      try {
        const supabase = createClient()
        const [{ data: c }, { data: m }] = await Promise.all([
          supabase.from('campaigns').select('*, creator:profiles!creator_id(*)').eq('id', id).single(),
          supabase.from('campaign_members').select('*, profile:profiles(*)').eq('campaign_id', id),
        ])
        if (!active) return
        if (c) setRemoteCampaign(c as unknown as Campaign)
        if (m) {
          const typedMembers = m as unknown as (CampaignMember & { profile: Profile })[]
          setMembers(typedMembers)
          setRemoteIsMember(typedMembers.some((mb) => mb.user_id === user?.id))
        }
      } catch {
        // Store fallback active
      }
      if (active) setLoading(false)
    }
    fetchData()
    return () => { active = false }
  }, [id, user?.id])

  const handleJoin = async () => {
    if (!campaign) return
    if (!user?.id) {
      toast.error('Please sign in to join this clean-up drive!')
      router.push('/onboarding/email')
      return
    }

    setJoinLoading(true)

    // Optimistic immediate UI + store update
    useNGOStore.getState().joinCampaign(campaign.id)
    setIsMember(true)
    showXPToast(XP_EVENTS.JOIN_CAMPAIGN, 'Joined campaign! ✊ +20 XP')

    const newCount = (campaign.member_count || members.length) + 1
    if (newCount >= campaign.members_needed) {
      toast.success('🎉 Campaign is FULL! Squad chat unlocked!')
      setCampaign(prev => prev ? { ...prev, status: 'full', member_count: newCount, is_member: true } : prev)
    } else {
      toast.success('You joined the clean-up!')
      setCampaign(prev => prev ? { ...prev, member_count: newCount, is_member: true } : prev)
    }

    setJoinLoading(false)
    setShowConsent(false)

    if (isSupabaseConfigured) {
      const supabase = createClient()
      Promise.all([
        supabase.from('campaign_members').insert({
          campaign_id: campaign.id,
          user_id: user.id,
          consent_accepted: true,
        }),
        supabase.from('xp_events').insert({
          user_id: user.id,
          amount: XP_EVENTS.JOIN_CAMPAIGN,
          reason: 'Joined a campaign',
        }),
        Promise.resolve(
          supabase.rpc('increment_xp', { user_id: user.id, amount: XP_EVENTS.JOIN_CAMPAIGN })
        ).then(() => refreshProfile()).catch(() => {}),
      ]).catch((err) => console.warn('Supabase join notice:', err))
    }
  }

  if (loading) {
    return (
      <div className="min-h-dvh bg-[#F5F4F0] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#1A1A1A] border-t-transparent animate-spin" />
      </div>
    )
  }

  if (!campaign) {
    return (
      <div className="min-h-dvh bg-[#F5F4F0] flex flex-col items-center justify-center p-6 space-y-4">
        <p className="text-[#9A9894] font-semibold">Campaign not found</p>
        <Link href="/home" className="bg-[#1A1A1A] text-white px-5 py-2.5 rounded-[14px] text-sm font-bold">
          Back to Home Feed
        </Link>
      </div>
    )
  }

  const canJoin = !isMember && ['live', 'scheduled'].includes(campaign.status)
  const filledCount = campaign.member_count || members.length
  const pct = Math.round((filledCount / campaign.members_needed) * 100)
  const photos = campaign.photo_urls && campaign.photo_urls.length > 0 ? campaign.photo_urls : [FALLBACK_IMAGE]

  return (
    <div className="min-h-dvh bg-[#F5F4F0] pb-16">
      {/* Top Navigation Bar */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-2 flex items-center justify-between">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-sm font-bold text-[#1A1A1A] bg-white px-3.5 py-2 rounded-[14px] shadow-sm hover:bg-[#E8E6E1] transition-all"
        >
          <ArrowLeft size={16} />
          <span>Back to Clean-ups</span>
        </button>

        <button
          onClick={() => {
            if (navigator.share) {
              navigator.share({ title: campaign.title, url: window.location.href })
            } else {
              toast.success('Link copied to clipboard!')
            }
          }}
          className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#1A1A1A] shadow-sm hover:bg-[#E8E6E1] transition-all"
          title="Share Campaign"
        >
          <Share2 size={18} />
        </button>
      </div>

      {/* Main 2-Column Responsive Layout */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* Left Column: Media & Story (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Hero Main Photo */}
            <div className="relative w-full h-80 sm:h-96 md:h-[420px] rounded-[24px] overflow-hidden shadow-card bg-[#E8E6E1]">
              <Image
                src={photos[activePhotoIdx] || photos[0]}
                alt={campaign.title}
                fill
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-cover"
                preload
                loading="eager"
              />
              <div className="absolute top-4 left-4">
                <StatusBadge status={campaign.status} />
              </div>
            </div>

            {/* Multiple Photo Thumbnails */}
            {photos.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {photos.map((p, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`relative w-20 h-20 rounded-[16px] overflow-hidden shrink-0 border-2 transition-all ${
                      activePhotoIdx === idx ? 'border-[#1A1A1A] scale-105' : 'border-transparent opacity-70'
                    }`}
                  >
                    <Image src={p} alt="" fill sizes="80px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Story & Description Card */}
            <div className="bg-white rounded-[24px] p-6 sm:p-7 shadow-card border border-[#E8E6E1]/70 space-y-4">
              <h2 className="text-xl font-black text-[#1A1A1A]">About this Clean-up</h2>
              <p className="text-sm sm:text-base text-[#4A4844] leading-relaxed whitespace-pre-line">
                {campaign.description || 'Join your neighbours in cleaning and beautifying this public space. Every pair of hands makes an immediate difference!'}
              </p>

              {/* What to Bring Checklist */}
              <div className="pt-2 border-t border-[#E8E6E1]/60 space-y-3">
                <h4 className="text-xs font-extrabold text-[#1A1A1A] uppercase tracking-wider">What to bring:</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#5A5854]">
                  <div className="flex items-center gap-2 bg-[#F5F4F0] p-2.5 rounded-[12px]">
                    <span className="text-base">🧤</span>
                    <span>Gloves (rubber / gardening)</span>
                  </div>
                  <div className="flex items-center gap-2 bg-[#F5F4F0] p-2.5 rounded-[12px]">
                    <span className="text-base">🗑️</span>
                    <span>Sturdy trash / recycling bags</span>
                  </div>
                  <div className="flex items-center gap-2 bg-[#F5F4F0] p-2.5 rounded-[12px]">
                    <span className="text-base">💧</span>
                    <span>Reusable water bottle</span>
                  </div>
                  <div className="flex items-center gap-2 bg-[#F5F4F0] p-2.5 rounded-[12px]">
                    <span className="text-base">🧢</span>
                    <span>Sun cap & comfortable shoes</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Organizer Card */}
            {campaign.creator && (
              <div className="bg-white rounded-[20px] p-5 shadow-card border border-[#E8E6E1]/70 flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <Avatar src={campaign.creator.avatar_url} name={campaign.creator.name} size="md" />
                  <div>
                    <p className="text-xs text-[#9A9894] font-semibold">Organized by</p>
                    <p className="text-sm font-extrabold text-[#1A1A1A]">{campaign.creator.name}</p>
                    <p className="text-[11px] text-[#7A7874]">@{campaign.creator.username}</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#6B8F71] bg-[#6B8F71]/10 px-3 py-1.5 rounded-full">
                  Lead Volunteer
                </span>
              </div>
            )}

          </div>

          {/* Right Column: Sticky Action Box (5 cols) */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-20">

            <div className="bg-white rounded-[24px] p-6 sm:p-7 shadow-card border border-[#E8E6E1]/70 space-y-6">
              
              {/* Header Title & Date */}
              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-black text-[#1A1A1A] leading-tight">
                  {campaign.title}
                </h1>
                <p className="text-xs text-[#9A9894]">
                  Posted {formatRelativeTime(campaign.created_at)}
                </p>
              </div>

              {/* Time & Place Details */}
              <div className="space-y-3 bg-[#F5F4F0] rounded-[18px] p-4 text-sm">
                <div className="flex items-start gap-3">
                  <Calendar size={18} className="text-[#C4714A] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#1A1A1A]">When</p>
                    <p className="text-xs text-[#7A7874]">{formatCampaignTime(campaign.scheduled_at)}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 pt-2 border-t border-[#E8E6E1]">
                  <MapPin size={18} className="text-[#C4714A] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#1A1A1A]">Where</p>
                    <p className="text-xs text-[#7A7874] leading-relaxed">{campaign.location_name}</p>
                  </div>
                </div>
              </div>

              {/* Volunteers Progress */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-[#1A1A1A]">
                    <Users size={15} className="text-[#6B8F71]" />
                    <span>{filledCount} of {campaign.members_needed} volunteers joined</span>
                  </div>
                  <span className="font-black text-sm text-[#1A1A1A]">{pct}%</span>
                </div>

                <div className="h-2.5 bg-[#E8E6E1] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${Math.min(100, pct)}%`,
                      background: campaign.status === 'full' ? '#6B8F71' : '#1A1A1A'
                    }}
                  />
                </div>

                {/* Member avatars */}
                <div className="flex items-center justify-between pt-1">
                  <AvatarGroup
                    profiles={members.map(m => ({ name: m.profile?.name || 'V', avatar_url: m.profile?.avatar_url }))}
                  />
                  <span className="text-[11px] text-[#9A9894] font-medium">
                    {campaign.members_needed - filledCount > 0
                      ? `${campaign.members_needed - filledCount} spots left`
                      : 'Squad target reached!'}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3 pt-2">
                {canJoin && (
                  <Button variant="sage" size="lg" fullWidth onClick={() => setShowConsent(true)} className="py-4 text-base shadow-button">
                    ✋ Join Campaign (+20 XP)
                  </Button>
                )}

                {isMember && campaign.status === 'full' && (
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={() => router.push(`/campaign/${campaign.id}/chat`)}
                    className="py-4 text-base shadow-button"
                  >
                    <MessageCircle size={18} className="mr-2" />
                    Open Squad Discussion Chat
                  </Button>
                )}

                {isMember && campaign.status !== 'full' && campaign.status !== 'completed' && (
                  <div className="bg-[#6B8F71]/10 rounded-[16px] p-4 text-center space-y-1">
                    <p className="text-sm font-bold text-[#6B8F71]">✓ You are registered for this clean-up!</p>
                    <p className="text-xs text-[#7A7874]">
                      Group chat unlocks automatically when {campaign.members_needed - filledCount} more volunteers join.
                    </p>
                  </div>
                )}

                {campaign.status === 'completed' && (
                  <Button
                    variant="secondary"
                    size="lg"
                    fullWidth
                    onClick={() => router.push(`/campaign/${campaign.id}/result`)}
                    className="py-4 text-base font-bold"
                  >
                    🏆 View Before & After Results
                  </Button>
                )}
              </div>

            </div>

          </div>

        </div>
      </main>

      <ConsentModal
        open={showConsent}
        onClose={() => setShowConsent(false)}
        onConfirm={handleJoin}
        loading={joinLoading}
        campaignTitle={campaign.title}
      />
    </div>
  )
}
