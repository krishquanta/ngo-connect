'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Send, Pin, CheckCircle2, Lock, ShieldCheck, Flag } from 'lucide-react'
import Avatar from '@/components/ui/Avatar'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { Textarea } from '@/components/ui/Input'
import PageHeader from '@/components/layout/PageHeader'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { useAuth } from '@/lib/auth-context'
import { DEMO_USER } from '@/lib/mock-data'
import { useNGOStore } from '@/lib/store'
import { formatRelativeTime } from '@/lib/utils'
import {
  isChatReadOnly,
  moderateChatMessage,
  REPORT_REASONS,
  type ReportReason,
} from '@/lib/chat-moderation'
import type { Message, Campaign, Profile } from '@/lib/types'
import { showXPToast } from '@/components/gamification/XPToast'
import { XP_EVENTS } from '@/lib/constants'
import toast from 'react-hot-toast'

const EMPTY_MESSAGES: Message[] = []
const PUBLIC_PROFILE_FIELDS = 'id, name, username, avatar_url, rank'
const MAX_MESSAGE_LENGTH = 1000

type AccessState = 'checking' | 'allowed' | 'unauthenticated' | 'not_member' | 'not_found' | 'error'

function appendUniqueMessage(
  prev: (Message & { profile?: Profile })[],
  next: Message & { profile?: Profile }
) {
  if (prev.some((m) => m.id === next.id)) return prev
  return [...prev, next]
}

export default function ChatPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { user, profile, loading: authLoading } = useAuth()
  const bottomRef = useRef<HTMLDivElement>(null)
  const didInitialScroll = useRef(false)

  const storeCampaign = useNGOStore((s) => s.campaigns.find((c) => c.id === id) || null)
  const storeMessages = useNGOStore((s) => s.messages[id] ?? EMPTY_MESSAGES)
  const storeSendMessage = useNGOStore((s) => s.sendMessage)
  const storeCompleteCampaign = useNGOStore((s) => s.completeCampaign)

  const isDemoUser = user?.id === DEMO_USER.id
  const requestKey =
    isSupabaseConfigured && !authLoading && user?.id && !isDemoUser ? `${id}:${user.id}` : null

  const [remoteState, setRemoteState] = useState<{
    key: string
    status: Exclude<AccessState, 'checking' | 'unauthenticated'>
    campaign: Campaign | null
    messages: (Message & { profile?: Profile })[]
  } | null>(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [reportTarget, setReportTarget] = useState<Message & { profile?: Profile } | null>(null)
  const [reportReason, setReportReason] = useState<ReportReason>('grooming')
  const [reportDetails, setReportDetails] = useState('')
  const [reporting, setReporting] = useState(false)
  const [reportedIds, setReportedIds] = useState<Set<string>>(() => new Set())

  const currentRemote = requestKey && remoteState?.key === requestKey ? remoteState : null
  const accessState: AccessState = !isSupabaseConfigured
    ? 'allowed'
    : authLoading
      ? 'checking'
      : !requestKey
        ? 'unauthenticated'
        : currentRemote?.status ?? 'checking'

  const activeCampaign = isSupabaseConfigured ? (currentRemote?.campaign ?? null) : storeCampaign
  const messages = isSupabaseConfigured ? (currentRemote?.messages ?? EMPTY_MESSAGES) : storeMessages

  useEffect(() => {
    if (!requestKey || !user?.id) return

    let active = true
    let channel: ReturnType<ReturnType<typeof createClient>['channel']> | null = null
    const supabase = createClient()

    const init = async () => {
      try {
        const [{ data: c, error: campErr }, { data: membership, error: memberErr }] = await Promise.all([
          supabase
            .from('campaigns')
            .select('id, creator_id, title, location_name, photo_urls, status')
            .eq('id', id)
            .maybeSingle(),
          supabase
            .from('campaign_members')
            .select('id')
            .eq('campaign_id', id)
            .eq('user_id', user.id)
            .maybeSingle(),
        ])

        if (!active) return
        if (campErr || memberErr) {
          console.error('Chat access check failed:', campErr || memberErr)
          setRemoteState({ key: requestKey, status: 'error', campaign: null, messages: [] })
          return
        }
        if (!c) {
          setRemoteState({ key: requestKey, status: 'not_found', campaign: null, messages: [] })
          return
        }

        const hasAccess = c.creator_id === user.id || Boolean(membership)
        if (!hasAccess) {
          setRemoteState({
            key: requestKey,
            status: 'not_member',
            campaign: c as Campaign,
            messages: [],
          })
          return
        }

        const { data: msgs, error: msgErr } = await supabase
          .from('messages')
          .select(`id, campaign_id, user_id, content, photo_url, pinned, created_at, profile:profiles(${PUBLIC_PROFILE_FIELDS})`)
          .eq('campaign_id', id)
          .order('created_at')

        if (!active) return
        if (msgErr) {
          console.error('Message load failed:', msgErr)
          setRemoteState({
            key: requestKey,
            status: 'error',
            campaign: c as Campaign,
            messages: [],
          })
          return
        }

        setRemoteState({
          key: requestKey,
          status: 'allowed',
          campaign: c as Campaign,
          messages: (msgs ?? []) as unknown as (Message & { profile?: Profile })[],
        })

        channel = supabase
          .channel(`chat:${id}`)
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'messages', filter: `campaign_id=eq.${id}` },
            async (payload) => {
              const { data: msg } = await supabase
                .from('messages')
                .select(`id, campaign_id, user_id, content, photo_url, pinned, created_at, profile:profiles(${PUBLIC_PROFILE_FIELDS})`)
                .eq('id', payload.new.id)
                .maybeSingle()
              if (active && msg) {
                setRemoteState((prev) => {
                  if (!prev || prev.key !== requestKey) return prev
                  return {
                    ...prev,
                    messages: appendUniqueMessage(
                      prev.messages,
                      msg as unknown as Message & { profile?: Profile }
                    ),
                  }
                })
              }
            }
          )
          .subscribe()
      } catch (err) {
        console.error('Chat initialization error:', err)
        if (active) {
          setRemoteState({ key: requestKey, status: 'error', campaign: null, messages: [] })
        }
      }
    }

    init()

    return () => {
      active = false
      if (channel) supabase.removeChannel(channel)
    }
  }, [id, user?.id, requestKey])

  useEffect(() => {
    if (accessState !== 'allowed' || !bottomRef.current) return
    bottomRef.current.scrollIntoView({ behavior: didInitialScroll.current ? 'smooth' : 'auto' })
    didInitialScroll.current = true
  }, [messages.length, accessState])

  const handleSend = async () => {
    const content = text.trim()
    if (!content || sending || isChatReadOnly(activeCampaign?.status)) return

    if (!isSupabaseConfigured) {
      const moderation = moderateChatMessage(content)
      if (!moderation.allowed) {
        toast.error(moderation.reason || 'Message blocked by safety filter.')
        return
      }
      setText('')
      storeSendMessage(id, content)
      return
    }

    setSending(true)
    try {
      const res = await fetch('/api/chat/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaignId: id, content }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'Could not send message.')
        return
      }

      setText('')
      if (data.message && requestKey) {
        setRemoteState((prev) => {
          if (!prev || prev.key !== requestKey) return prev
          return {
            ...prev,
            messages: appendUniqueMessage(prev.messages, data.message),
          }
        })
      }
    } catch {
      toast.error('Network error. Message was not sent.')
    } finally {
      setSending(false)
    }
  }

  const openReportModal = (msg: Message & { profile?: Profile }) => {
    setReportTarget(msg)
    setReportReason('grooming')
    setReportDetails('')
  }

  const submitReport = async () => {
    if (!reportTarget || reporting) return
    setReporting(true)

    if (!isSupabaseConfigured) {
      setReportedIds((prev) => {
        const next = new Set(prev)
        next.add(reportTarget.id)
        return next
      })
      toast.success('Report submitted for safety review.')
      setReportTarget(null)
      setReporting(false)
      return
    }

    try {
      const res = await fetch('/api/chat/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messageId: reportTarget.id,
          reason: reportReason,
          details: reportDetails.trim() || null,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (res.status === 409) {
          setReportedIds((prev) => {
            const next = new Set(prev)
            next.add(reportTarget.id)
            return next
          })
          setReportTarget(null)
        }
        toast.error(data.error || 'Could not submit report.')
        return
      }

      setReportedIds((prev) => {
        const next = new Set(prev)
        next.add(reportTarget.id)
        return next
      })
      toast.success('Report submitted. Thank you for helping keep this chat safe.')
      setReportTarget(null)
    } catch {
      toast.error('Network error. Report was not submitted.')
    } finally {
      setReporting(false)
    }
  }

  const isCreator = isSupabaseConfigured
    ? Boolean(user?.id && activeCampaign?.creator_id && activeCampaign.creator_id === user.id)
    : Boolean(!activeCampaign?.creator_id || activeCampaign.creator_id === DEMO_USER.id)

  const markComplete = async () => {
    if (!isCreator) return
    setCompleting(true)

    if (!isSupabaseConfigured) {
      storeCompleteCampaign(id, {
        campaign_id: id,
        before_photo_urls: activeCampaign?.photo_urls || [],
        after_photo_urls: [],
        team_photo_url: null,
        note: null,
      })
      showXPToast(XP_EVENTS.CAMPAIGN_COMPLETED, 'Mission complete! +50 XP')
      toast.success('🏆 Clean-up marked complete!')
      router.push(`/campaign/${id}/result`)
      setCompleting(false)
      return
    }

    if (!user?.id) {
      setCompleting(false)
      return
    }

    const supabase = createClient()
    const { error: updateError } = await supabase
      .from('campaigns')
      .update({ status: 'completed', completed_at: new Date().toISOString() })
      .eq('id', id)
      .eq('creator_id', user.id)

    if (updateError) {
      toast.error('Could not mark campaign complete.')
      setCompleting(false)
      return
    }

    setRemoteState((prev) => {
      if (!prev || prev.key !== requestKey || !prev.campaign) return prev
      return {
        ...prev,
        campaign: { ...prev.campaign, status: 'completed', completed_at: new Date().toISOString() },
      }
    })

    await supabase.from('xp_events').insert({
      user_id: user.id,
      amount: XP_EVENTS.CAMPAIGN_COMPLETED,
      reason: 'Campaign completed',
    })

    showXPToast(XP_EVENTS.CAMPAIGN_COMPLETED, 'Mission complete! +50 XP')
    toast.success('🏆 Clean-up marked complete!')
    router.push(`/campaign/${id}/result`)
    setCompleting(false)
  }

  if (accessState !== 'allowed') {
    return (
      <div className="flex flex-col h-dvh bg-[#F5F4F0] max-w-4xl mx-auto w-full md:border-x md:border-[#E8E6E1] md:shadow-card">
        <PageHeader title="Group Chat" />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
          {accessState === 'checking' ? (
            <div className="w-8 h-8 rounded-full border-2 border-[#1A1A1A] border-t-transparent animate-spin" />
          ) : (
            <>
              <div className="w-14 h-14 rounded-full bg-[#E8E6E1] flex items-center justify-center text-[#1A1A1A]">
                <Lock size={24} />
              </div>
              {accessState === 'unauthenticated' && (
                <>
                  <h2 className="text-xl font-black text-[#1A1A1A]">Sign in required</h2>
                  <p className="text-sm text-[#9A9894] max-w-xs">
                    Sign in with a verified account to view and participate in squad chats.
                  </p>
                  <Button variant="primary" size="md" onClick={() => router.push('/onboarding/email')}>
                    Sign In
                  </Button>
                </>
              )}
              {accessState === 'not_member' && (
                <>
                  <h2 className="text-xl font-black text-[#1A1A1A]">Squad members only</h2>
                  <p className="text-sm text-[#9A9894] max-w-xs">
                    Join this campaign first to unlock its group chat.
                  </p>
                  <Button variant="primary" size="md" onClick={() => router.push(`/campaign/${id}`)}>
                    Back to Campaign
                  </Button>
                </>
              )}
              {accessState === 'not_found' && (
                <>
                  <h2 className="text-xl font-black text-[#1A1A1A]">Campaign not found</h2>
                  <Button variant="primary" size="md" onClick={() => router.push('/home')}>
                    Back to Home
                  </Button>
                </>
              )}
              {accessState === 'error' && (
                <>
                  <h2 className="text-xl font-black text-[#1A1A1A]">Could not load chat</h2>
                  <p className="text-sm text-[#9A9894] max-w-xs">
                    Unable to verify chat access right now. Please try again.
                  </p>
                  <Button variant="primary" size="md" onClick={() => router.push(`/campaign/${id}`)}>
                    Back to Campaign
                  </Button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    )
  }

  const pinnedMsg = messages.find((m) => m.pinned)
  const chatReadOnly = isChatReadOnly(activeCampaign?.status)
  const isCompleted = activeCampaign?.status === 'completed'

  return (
    <div className="flex flex-col h-dvh bg-[#F5F4F0] max-w-4xl mx-auto w-full md:border-x md:border-[#E8E6E1] md:shadow-card">
      <PageHeader
        title={activeCampaign?.title || 'Group Chat'}
        right={
          isCreator && !chatReadOnly ? (
            <button
              onClick={markComplete}
              disabled={completing}
              className="text-[#6B8F71] p-1 active:scale-90 transition-transform"
              title="Mark as Complete"
            >
              <CheckCircle2 size={24} />
            </button>
          ) : undefined
        }
      />

      {/* Campaign Banner */}
      <div className="mx-4 mb-2 bg-[#1A1A1A] text-[#F5F4F0] rounded-[16px] px-4 py-2.5 flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 font-bold">
          <span
            className={`w-2 h-2 rounded-full ${
              chatReadOnly ? 'bg-[#9A9894]' : 'bg-[#6B8F71] live-dot'
            }`}
          />
          <span>
            {isCompleted
              ? 'Clean-up Complete · Read-Only'
              : chatReadOnly
                ? 'Chat Closed'
                : 'Squad Discussion Active'}
          </span>
        </div>
        <span className="text-[#9A9894] font-medium">{activeCampaign?.location_name?.split(',')[0]}</span>
      </div>

      {/* Safety Banner */}
      <div className="mx-4 mb-2 bg-[#FEF3C7] border border-[#F59E0B]/40 text-[#78350F] rounded-[14px] px-3.5 py-2.5 flex items-start gap-2.5 text-xs leading-relaxed">
        <ShieldCheck size={16} className="text-[#B45309] shrink-0 mt-0.5" />
        <p>
          <span className="font-bold">Safety reminder:</span> Keep plans in this group chat. Do not share phone numbers, emails, social handles, or meet privately. Messages are filtered and can be reported.
        </p>
      </div>

      {/* Pinned message */}
      {pinnedMsg && (
        <div className="mx-4 mb-2 bg-[#E8E6E1] rounded-[14px] p-3 flex items-start gap-2 shadow-sm">
          <Pin size={14} className="text-[#C4714A] shrink-0 mt-0.5" />
          <p className="text-xs text-[#1A1A1A] font-semibold leading-relaxed">{pinnedMsg.content}</p>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-2 space-y-3">
        {messages.map((msg) => {
          const isMe = isSupabaseConfigured
            ? msg.user_id === user?.id
            : msg.user_id === DEMO_USER.id
          const isReported = reportedIds.has(msg.id)
          return (
            <div key={msg.id} className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
              {!isMe && <Avatar src={msg.profile?.avatar_url} name={msg.profile?.name || 'V'} size="xs" />}
              <div className={`max-w-[75%] space-y-1 ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                {!isMe && <span className="text-[10px] font-bold text-[#9A9894] px-1">{msg.profile?.name}</span>}
                <div className="flex items-end gap-1.5">
                  <div className={`px-4 py-2.5 rounded-[18px] text-sm leading-relaxed ${
                    isMe
                      ? 'bg-[#1A1A1A] text-[#F5F4F0] rounded-br-[4px]'
                      : 'bg-white text-[#1A1A1A] rounded-bl-[4px] shadow-card'
                  }`}>
                    {msg.content}
                  </div>
                  {!isMe && (
                    <button
                      type="button"
                      onClick={() => openReportModal(msg)}
                      disabled={isReported}
                      aria-label={isReported ? 'Message reported' : 'Report message'}
                      title={isReported ? 'Reported' : 'Report message'}
                      className="p-1.5 rounded-full text-[#9A9894] hover:text-[#C4714A] hover:bg-[#E8E6E1] disabled:text-[#C4714A] disabled:opacity-70 transition-colors shrink-0"
                    >
                      <Flag size={13} />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 px-1">
                  <span className="text-[9px] text-[#9A9894]">{formatRelativeTime(msg.created_at)}</span>
                  {isReported && (
                    <span className="text-[9px] font-bold text-[#C4714A]">Reported</span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {/* Mark complete banner */}
      {isCreator && !chatReadOnly && (
        <div className="mx-4 mb-2">
          <button
            onClick={markComplete}
            disabled={completing}
            className="w-full bg-[#6B8F71] hover:bg-[#5a7d60] text-white rounded-[14px] py-3 text-sm font-bold flex items-center justify-center gap-2 active:scale-95 transition-all shadow-button"
          >
            <CheckCircle2 size={18} />
            <span>Finish Cleaning & Post Results 🏆</span>
          </button>
        </div>
      )}

      {/* Read-only notice */}
      {chatReadOnly && (
        <div className="mx-4 mb-2 bg-[#E8E6E1] text-[#5A5854] rounded-[14px] px-4 py-2.5 flex items-center gap-2 text-xs font-semibold">
          <Lock size={14} className="shrink-0" />
          <span>
            {isCompleted
              ? 'This clean-up is complete. Chat is now read-only, though you can still report past messages.'
              : 'This campaign chat is closed and read-only.'}
          </span>
        </div>
      )}

      {/* Input */}
      <div className="px-4 pb-6 pt-2 safe-bottom">
        <div className="flex items-center gap-2 bg-white rounded-full px-4 py-2 shadow-card border border-[#E8E6E1]">
          <Avatar src={profile?.avatar_url} name={profile?.name || 'U'} size="xs" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            maxLength={MAX_MESSAGE_LENGTH}
            disabled={sending || chatReadOnly}
            placeholder={
              isCompleted
                ? 'Chat is read-only after completion'
                : chatReadOnly
                  ? 'This chat is closed'
                  : 'Discuss meetup, bags, juices...'
            }
            className="flex-1 bg-transparent text-sm text-[#1A1A1A] placeholder:text-[#9A9894] outline-none disabled:opacity-60"
          />
          <button
            onClick={handleSend}
            disabled={!text.trim() || sending || chatReadOnly}
            className="w-8 h-8 rounded-full bg-[#1A1A1A] text-[#F5F4F0] flex items-center justify-center disabled:opacity-40 active:scale-95 transition-transform"
          >
            <Send size={14} />
          </button>
        </div>
      </div>

      {/* Report Modal */}
      <Modal open={Boolean(reportTarget)} onClose={() => !reporting && setReportTarget(null)}>
        <div className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-black text-[#1A1A1A]">Report message</h2>
            <p className="text-xs text-[#9A9894]">
              Reports are confidential and help protect volunteers in this squad.
            </p>
          </div>

          {reportTarget?.content && (
            <div className="bg-white rounded-[12px] px-3.5 py-2.5 text-xs text-[#5A5854] border border-[#E8E6E1] line-clamp-3">
              “{reportTarget.content}”
            </div>
          )}

          <div className="space-y-2">
            {REPORT_REASONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setReportReason(option.value)}
                className={`w-full text-left px-3.5 py-2.5 rounded-[12px] text-sm font-semibold border transition-colors ${
                  reportReason === option.value
                    ? 'bg-[#1A1A1A] text-[#F5F4F0] border-[#1A1A1A]'
                    : 'bg-white text-[#1A1A1A] border-[#E8E6E1] hover:bg-[#E8E6E1]/60'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <Textarea
            label="Details (optional)"
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder="Share any helpful context for moderators"
          />

          <div className="flex gap-2 pt-1">
            <Button
              variant="ghost"
              size="md"
              fullWidth
              disabled={reporting}
              onClick={() => setReportTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              fullWidth
              loading={reporting}
              onClick={submitReport}
            >
              Submit Report
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
