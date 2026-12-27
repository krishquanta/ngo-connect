import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isChatReadOnly, moderateChatMessage } from '@/lib/chat-moderation'
import { runAIModeration } from '@/lib/ai-moderation'
import { MAX_MESSAGE_LENGTH, validateSendPayload } from '@/lib/chat-validation'

const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX_MESSAGES = 10

const rateBuckets = new Map<string, number[]>()

function checkRateLimit(userId: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now()
  const cutoff = now - RATE_LIMIT_WINDOW_MS

  if (rateBuckets.size > 500) {
    for (const [key, timestamps] of rateBuckets) {
      const fresh = timestamps.filter((t) => t > cutoff)
      if (fresh.length === 0) rateBuckets.delete(key)
      else rateBuckets.set(key, fresh)
    }
  }

  const timestamps = (rateBuckets.get(userId) ?? []).filter((t) => t > cutoff)
  if (timestamps.length >= RATE_LIMIT_MAX_MESSAGES) {
    const oldest = timestamps[0]
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000))
    return { allowed: false, retryAfterSec }
  }

  timestamps.push(now)
  rateBuckets.set(userId, timestamps)
  return { allowed: true, retryAfterSec: 0 }
}

function isServerSupabaseConfigured() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  return Boolean(url && key && !url.includes('placeholder'))
}

export async function POST(request: Request) {
  if (!isServerSupabaseConfigured()) {
    return NextResponse.json({ error: 'Chat service is not configured.' }, { status: 503 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const parsed = validateSendPayload(body)
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 })
  }
  const { campaignId, content: trimmed } = parsed.value

  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Sign in required to send messages.' }, { status: 401 })
    }

    const limit = checkRateLimit(user.id)
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Sending too fast. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
      )
    }

    const { data: campaign, error: campaignError } = await supabase
      .from('campaigns')
      .select('id, creator_id, status')
      .eq('id', campaignId)
      .maybeSingle()

    if (campaignError) {
      console.error('Campaign lookup failed:', campaignError)
      return NextResponse.json({ error: 'Could not verify campaign.' }, { status: 500 })
    }

    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 })
    }

    if (isChatReadOnly(campaign.status)) {
      const msg =
        campaign.status === 'completed'
          ? 'This clean-up is complete. Chat is now read-only.'
          : 'This campaign chat is closed.'
      return NextResponse.json({ error: msg }, { status: 403 })
    }

    if (campaign.creator_id !== user.id) {
      const { data: membership, error: memberError } = await supabase
        .from('campaign_members')
        .select('id')
        .eq('campaign_id', campaignId)
        .eq('user_id', user.id)
        .maybeSingle()

      if (memberError) {
        console.error('Membership lookup failed:', memberError)
        return NextResponse.json({ error: 'Could not verify membership.' }, { status: 500 })
      }

      if (!membership) {
        return NextResponse.json(
          { error: 'Join this campaign to send messages.' },
          { status: 403 }
        )
      }
    }

    const moderation = moderateChatMessage(trimmed)
    const finalModeration = moderation.allowed ? await runAIModeration(trimmed) : moderation
    if (!finalModeration.allowed) {
      const { error: logError } = await supabase.from('moderation_events').insert({
        campaign_id: campaignId,
        user_id: user.id,
        rule: finalModeration.rule ?? 'unknown',
        category: finalModeration.category ?? 'safety_violation',
        content_snapshot: trimmed.slice(0, MAX_MESSAGE_LENGTH),
      })
      if (logError) {
        console.error('Moderation event log failed:', logError)
      }

      const status = finalModeration.rule === 'ai_unavailable' ? 503 : 422
      return NextResponse.json(
        { error: finalModeration.reason, code: finalModeration.category },
        { status }
      )
    }

    const { data: message, error: insertError } = await supabase
      .from('messages')
      .insert({
        campaign_id: campaignId,
        user_id: user.id,
        content: trimmed,
        photo_url: null,
        pinned: false,
      })
      .select('id, campaign_id, user_id, content, photo_url, pinned, created_at, profile:profiles(id, name, username, avatar_url, rank)')
      .single()

    if (insertError) {
      console.error('Message insert failed:', insertError)
      const status = insertError.code === '42501' ? 403 : 500
      return NextResponse.json(
        { error: status === 403 ? 'Not permitted to send this message.' : 'Message could not be sent.' },
        { status }
      )
    }

    return NextResponse.json({ message }, { status: 201 })
  } catch (err) {
    console.error('Unexpected chat send error:', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
