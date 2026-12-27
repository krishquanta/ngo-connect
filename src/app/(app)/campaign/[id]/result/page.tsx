'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams } from 'next/navigation'
import Image from 'next/image'
import { Camera, Trophy, Users, MapPin, Share2, Sparkles, CheckCircle2 } from 'lucide-react'
import PageHeader from '@/components/layout/PageHeader'
import Button from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Input'
import { AvatarGroup } from '@/components/ui/Avatar'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { useAuth } from '@/lib/auth-context'
import { useNGOStore } from '@/lib/store'
import { formatCampaignTime } from '@/lib/utils'
import { showXPToast } from '@/components/gamification/XPToast'
import { XP_EVENTS } from '@/lib/constants'
import type { Campaign, CampaignResult, Profile } from '@/lib/types'
import toast from 'react-hot-toast'

export default function ResultPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const teamRef = useRef<HTMLInputElement>(null)
  const afterRef = useRef<HTMLInputElement>(null)

  const storeCampaigns = useNGOStore((s) => s.campaigns)
  const storeResults = useNGOStore((s) => s.results)
  const storeCompleteCampaign = useNGOStore((s) => s.completeCampaign)
  const storeUser = useNGOStore((s) => s.currentUser)

  const initialCamp = storeCampaigns.find((c) => c.id === id) || null
  const initialRes = storeResults[id] || null

  const [campaign, setCampaign] = useState<Campaign | null>(initialCamp)
  const [result, setResult] = useState<CampaignResult | null>(initialRes)
  const [members, setMembers] = useState<{ profile: Profile }[]>([
    { profile: storeUser },
  ])
  const [teamFile, setTeamFile] = useState<File | null>(null)
  const [teamPreview, setTeamPreview] = useState<string | null>(initialRes?.team_photo_url || null)
  const [afterFiles, setAfterFiles] = useState<File[]>([])
  const [afterPreviews, setAfterPreviews] = useState<string[]>(initialRes?.after_photo_urls || [])
  const [note, setNote] = useState(initialRes?.note || '')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(Boolean(initialRes))

  useEffect(() => {
    if (storeResults[id]) {
      setResult(storeResults[id])
      setSubmitted(true)
    }
  }, [storeResults, id])

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    const init = async () => {
      try {
        const supabase = createClient()
        const [{ data: c }, { data: r }, { data: m }] = await Promise.all([
          supabase.from('campaigns').select('*').eq('id', id).single(),
          supabase.from('campaign_results').select('*').eq('campaign_id', id).single(),
          supabase.from('campaign_members').select('profile:profiles(*)').eq('campaign_id', id),
        ])
        if (!active) return
        if (c) setCampaign(c as any)
        if (r) {
          setResult(r as any)
          setSubmitted(true)
        }
        if (m && m.length > 0) setMembers(m as any)
      } catch {}
    }
    init()
    return () => { active = false }
  }, [id])

  const handleSubmit = async () => {
    setLoading(true)
    const afterPhotoList = afterPreviews.length > 0 ? afterPreviews : [
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80'
    ]
    const teamPhoto = teamPreview || 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&auto=format&fit=crop&q=80'

    // Save in local store immediately
    storeCompleteCampaign(id, {
      campaign_id: id,
      before_photo_urls: campaign?.photo_urls || [],
      after_photo_urls: afterPhotoList,
      team_photo_url: teamPhoto,
      note: note.trim() || null,
    })

    setResult({
      id: 'res_' + Date.now(),
      campaign_id: id,
      before_photo_urls: campaign?.photo_urls || [],
      after_photo_urls: afterPhotoList,
      team_photo_url: teamPhoto,
      note: note.trim() || null,
      created_at: new Date().toISOString(),
    })

    showXPToast(XP_EVENTS.UPLOAD_PHOTOS, 'Clean-up story published! +20 XP')
    toast.success('Results posted! 🏆')
    setSubmitted(true)
    setLoading(false)

    if (isSupabaseConfigured && user?.id) {
      const supabase = createClient()
      Promise.all([
        supabase.from('campaign_results').insert({
          campaign_id: id,
          before_photo_urls: campaign?.photo_urls || [],
          after_photo_urls: afterPhotoList,
          team_photo_url: teamPhoto,
          note: note.trim() || null,
        }),
        supabase.from('xp_events').insert({
          user_id: user.id,
          amount: XP_EVENTS.UPLOAD_PHOTOS,
          reason: 'Uploaded completion photos',
        }),
      ]).catch(() => {})
    }
  }

  if (!campaign) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#F5F4F0]">
        <div className="w-8 h-8 rounded-full border-2 border-[#1A1A1A] border-t-transparent animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-[#F5F4F0] pb-16 max-w-4xl mx-auto w-full px-4 sm:px-6">
      <PageHeader title="Mission Complete" />

      <div className="px-5 space-y-6">
        {/* Trophy Victory Banner */}
        <div className="bg-[#1A1A1A] rounded-[24px] p-6 text-center space-y-2 text-[#F5F4F0] shadow-card">
          <div className="text-5xl">🏆</div>
          <h2 className="text-2xl font-black tracking-tight">Mission Accomplished!</h2>
          <p className="text-[#9A9894] text-sm font-semibold">{campaign.title}</p>
          <div className="flex items-center justify-center gap-1.5 pt-1 text-xs text-[#E8E6E1]">
            <MapPin size={13} className="text-[#C4714A]" />
            <span>{campaign.location_name}</span>
          </div>
        </div>

        {/* Before ↔ After Comparison */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#9A9894] uppercase tracking-wider">Before ↔ After Transformation</p>
            <span className="text-xs text-[#6B8F71] font-bold">100% Cleaned</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="relative aspect-square rounded-[16px] overflow-hidden shadow-card bg-[#E8E6E1]">
              <Image
                src={campaign.photo_urls?.[0] || 'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=800&auto=format&fit=crop&q=80'}
                alt="Before Clean-up"
                fill
                sizes="(max-width: 896px) 50vw, 420px"
                className="object-cover"
              />
              <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur-sm text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full">
                BEFORE
              </div>
            </div>
            <div className="relative aspect-square rounded-[16px] overflow-hidden shadow-card bg-[#E8E6E1]">
              <Image
                src={
                  result?.after_photo_urls?.[0] ||
                  afterPreviews[0] ||
                  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80'
                }
                alt="After Clean-up"
                fill
                sizes="(max-width: 896px) 50vw, 420px"
                className="object-cover"
              />
              <div className="absolute bottom-2 left-2 bg-[#6B8F71] text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full">
                AFTER ✨
              </div>
            </div>
          </div>
        </div>

        {/* Team Photo Card */}
        {(result?.team_photo_url || teamPreview) && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#9A9894] uppercase tracking-wider">The Clean-up Squad</p>
            <div className="relative w-full aspect-video rounded-[20px] overflow-hidden shadow-card bg-[#E8E6E1]">
              <Image
                src={result?.team_photo_url || teamPreview!}
                alt="Volunteer Team"
                fill
                sizes="(max-width: 896px) 100vw, 850px"
                className="object-cover"
              />
            </div>
          </div>
        )}

        {/* Volunteers count */}
        <div className="bg-white rounded-[18px] p-4 flex items-center justify-between shadow-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#6B8F71]/10 flex items-center justify-center text-[#6B8F71]">
              <Users size={20} />
            </div>
            <div>
              <p className="font-extrabold text-[#1A1A1A] text-sm">Squad of Volunteers</p>
              <p className="text-xs text-[#9A9894]">{campaign.members_needed} members showed up</p>
            </div>
          </div>
          <span className="text-xs font-bold text-[#6B8F71] bg-[#6B8F71]/10 px-2.5 py-1 rounded-full">
            +50 XP Awarded
          </span>
        </div>

        {/* Note */}
        {result?.note && (
          <div className="bg-[#E8E6E1] rounded-[18px] p-4 border border-[#d8d6d1]">
            <p className="text-sm text-[#1A1A1A] font-medium italic leading-relaxed">
              "{result.note}"
            </p>
          </div>
        )}

        {/* Upload form if not already finalized */}
        {!submitted && (
          <div className="bg-white rounded-[20px] p-5 space-y-4 shadow-card">
            <h3 className="font-extrabold text-[#1A1A1A]">Share the Clean-up Story</h3>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => teamRef.current?.click()}
                className="h-28 rounded-[16px] border-2 border-dashed border-[#E8E6E1] flex flex-col items-center justify-center gap-1.5 text-[#9A9894] active:bg-[#E8E6E1] transition-colors overflow-hidden relative"
              >
                {teamPreview ? (
                  <Image src={teamPreview} alt="Team" fill sizes="(max-width: 896px) 50vw, 400px" className="object-cover" />
                ) : (
                  <>
                    <Camera size={22} />
                    <span className="text-xs font-semibold">Team Photo</span>
                  </>
                )}
              </button>

              <button
                onClick={() => afterRef.current?.click()}
                className="h-28 rounded-[16px] border-2 border-dashed border-[#E8E6E1] flex flex-col items-center justify-center gap-1.5 text-[#9A9894] active:bg-[#E8E6E1] transition-colors overflow-hidden relative"
              >
                {afterPreviews[0] ? (
                  <Image src={afterPreviews[0]} alt="After" fill sizes="(max-width: 896px) 50vw, 400px" className="object-cover" />
                ) : (
                  <>
                    <Sparkles size={22} className="text-[#6B8F71]" />
                    <span className="text-xs font-semibold">After Photo</span>
                  </>
                )}
              </button>
            </div>

            <input
              ref={teamRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) {
                  setTeamFile(f)
                  setTeamPreview(URL.createObjectURL(f))
                }
              }}
            />

            <input
              ref={afterRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) {
                  setAfterFiles([f])
                  setAfterPreviews([URL.createObjectURL(f)])
                }
              }}
            />

            <Textarea
              placeholder="e.g. We cleared 12 bags of single-use plastic along the 500m beach stretch!"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
            />

            <Button
              variant="sage"
              size="lg"
              fullWidth
              loading={loading}
              onClick={handleSubmit}
            >
              Post Clean-up Story 🏆
            </Button>
          </div>
        )}

        {/* Share Button */}
        <Button
          variant="secondary"
          size="lg"
          fullWidth
          onClick={() => {
            if (navigator.share) {
              navigator.share({
                title: campaign.title,
                text: `We cleaned ${campaign.location_name} with NGOConnect! 🌊`,
                url: window.location.href,
              })
            } else {
              toast.success('Link copied to clipboard!')
            }
          }}
        >
          <Share2 size={18} />
          <span>Share Clean-up Victory</span>
        </Button>
      </div>
    </div>
  )
}
