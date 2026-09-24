'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import { Send, Pin, CheckCircle2, Sparkles } from 'lucide-react'
import Avatar from '@/components/ui/Avatar'
import PageHeader from '@/components/layout/PageHeader'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/lib/auth-context'
import { useNGOStore } from '@/lib/store'
import { formatRelativeTime } from '@/lib/utils'
import type { Message, Campaign, Profile } from '@/lib/types'
import { showXPToast } from '@/components/gamification/XPToast'
import { XP_EVENTS } from '@/lib/constants'
import toast from 'react-hot-toast'

export default function ChatPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { user, profile } = useAuth()
  const supabase = createClient()
  const bottomRef = useRef<HTMLDivElement>(null)

  const storeCampaigns = useNGOStore((s) => s.campaigns)
  const storeMessages = useNGOStore((s) => s.messages[id] || [])
  const storeSendMessage = useNGOStore((s) => s.sendMessage)
  const storeCompleteCampaign = useNGOStore((s) => s.completeCampaign)

  const [campaign, setCampaign] = useState<Campaign | null>(
    storeCampaigns.find((c) => c.id === id) || null
  )
  const [messages, setMessages] = useState<(Message & { profile?: Profile })[]>(storeMessages)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [completing, setCompleting] = useState(false)

  // Sync with store
  useEffect(() => {
    const c = storeCampaigns.find((item) => item.id === id)
    if (c) setCampaign(c)
    if (storeMessages.length > 0) setMessages(storeMessages)
  }, [storeCampaigns, storeMessages, id])

  useEffect(() => {
    const init = async () => {
      try {
        const [{ data: c }, { data: msgs }] = await Promise.all([
          supabase.from('campaigns').select('*').eq('id', id).single(),
          supabase.from('messages').select('*, profile:profiles(*)').eq('campaign_id', id).order('created_at'),
        ])
        if (c) setCampaign(c as any)
        if (msgs && msgs.length > 0) setMessages(msgs as any)
      } catch {}
    }
    init()

    try {
      const channel = supabase
        .channel(`chat:${id}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `campaign_id=eq.${id}` },
          async (payload) => {
            const { data: msg } = await supabase
              .from('messages').select('*, profile:profiles(*)').eq('id', payload.new.id).single()
            if (msg) setMessages(prev => [...prev, msg as any])
          }
        ).subscribe()

      return () => { supabase.removeChannel(channel) }
    } catch {}
  }, [id, user])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async () => {
    if (!text.trim()) return
    const content = text.trim()
    setText('')
    setSending(true)

    // Send in local reactive store
    storeSendMessage(id, content)

    try {
      if (user?.id) {
        await supabase.from('messages').insert({
          campaign_id: id,
          user_id: user.id,
          content,
          pinned: false,
        })
      }
    } catch {}

    setSending(false)
  }

  const markComplete = async () => {
    setCompleting(true)
    try {
      if (user?.id) {
        await supabase
          .from('campaigns')
          .update({ status: 'completed', completed_at: new Date().toISOString() })
          .eq('id', id)
        await supabase.from('xp_events').insert({
          user_id: user.id,
          amount: XP_EVENTS.CAMPAIGN_COMPLETED,
          reason: 'Campaign completed',
        })
      }
    } catch {}

    // Complete in store
    storeCompleteCampaign(id, {
      campaign_id: id,
      before_photo_urls: campaign?.photo_urls || [],
      after_photo_urls: [],
      team_photo_url: null,
      note: null,
    })

    showXPToast(XP_EVENTS.CAMPAIGN_COMPLETED, 'Mission complete! +50 XP')
    toast.success('🏆 Clean-up marked complete!')
    router.push(`/campaign/${id}/result`)
    setCompleting(false)
  }

  const pinnedMsg = messages.find(m => m.pinned)
  const isCreator = !campaign?.creator_id || campaign?.creator_id === user?.id || campaign?.creator_id === 'usr_demo_asif'

  return (
    <div className="flex flex-col h-dvh bg-[#F5F4F0] max-w-4xl mx-auto w-full md:border-x md:border-[#E8E6E1] md:shadow-card">
      <PageHeader
        title={campaign?.title || 'Group Chat'}
        right={
          isCreator ? (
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
          <span className="w-2 h-2 rounded-full bg-[#6B8F71] live-dot" />
          <span>Squad Discussion Active</span>
        </div>
        <span className="text-[#9A9894] font-medium">{campaign?.location_name?.split(',')[0]}</span>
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
          const isMe = msg.user_id === user?.id || msg.user_id === 'usr_demo_asif'
          return (
            <div key={msg.id} className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
              {!isMe && <Avatar src={msg.profile?.avatar_url} name={msg.profile?.name || 'V'} size="xs" />}
              <div className={`max-w-[75%] space-y-1 ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                {!isMe && <span className="text-[10px] font-bold text-[#9A9894] px-1">{msg.profile?.name}</span>}
                <div className={`px-4 py-2.5 rounded-[18px] text-sm leading-relaxed ${
                  isMe
                    ? 'bg-[#1A1A1A] text-[#F5F4F0] rounded-br-[4px]'
                    : 'bg-white text-[#1A1A1A] rounded-bl-[4px] shadow-card'
                }`}>
                  {msg.content}
                </div>
                <span className="text-[9px] text-[#9A9894] px-1">{formatRelativeTime(msg.created_at)}</span>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {/* Mark complete banner */}
      {isCreator && campaign?.status !== 'completed' && (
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

      {/* Input */}
      <div className="px-4 pb-6 pt-2 safe-bottom">
        <div className="flex items-center gap-2 bg-white rounded-full px-4 py-2 shadow-card border border-[#E8E6E1]">
          <Avatar src={profile?.avatar_url} name={profile?.name || 'U'} size="xs" />
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder="Discuss meetup, bags, juices..."
            className="flex-1 bg-transparent text-sm text-[#1A1A1A] placeholder:text-[#9A9894] outline-none"
          />
          <button
            onClick={handleSend}
            disabled={!text.trim() || sending}
            className="w-8 h-8 rounded-full bg-[#1A1A1A] text-[#F5F4F0] flex items-center justify-center disabled:opacity-40 active:scale-95 transition-transform"
          >
            <Send size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}
