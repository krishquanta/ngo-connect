import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { validateReportPayload } from '@/lib/chat-validation'

function isServerSupabaseConfigured() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  return Boolean(url && key && !url.includes('placeholder'))
}

export async function POST(request: Request) {
  if (!isServerSupabaseConfigured()) {
    return NextResponse.json({ error: 'Reporting service is not configured.' }, { status: 503 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const parsed = validateReportPayload(body)
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 })
  }
  const { messageId, reason, details: cleanDetails } = parsed.value

  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Sign in required to report messages.' }, { status: 401 })
    }

    const { data: message, error: msgError } = await supabase
      .from('messages')
      .select('id, campaign_id, user_id')
      .eq('id', messageId)
      .maybeSingle()

    if (msgError) {
      console.error('Report message lookup failed:', msgError)
      return NextResponse.json({ error: 'Could not look up message.' }, { status: 500 })
    }

    if (!message) {
      return NextResponse.json({ error: 'Message not found.' }, { status: 404 })
    }

    if (message.user_id === user.id) {
      return NextResponse.json({ error: 'You cannot report your own message.' }, { status: 400 })
    }

    const { data: campaign, error: campError } = await supabase
      .from('campaigns')
      .select('id, creator_id')
      .eq('id', message.campaign_id)
      .maybeSingle()

    if (campError || !campaign) {
      console.error('Report campaign lookup failed:', campError)
      return NextResponse.json({ error: 'Could not verify campaign.' }, { status: 500 })
    }

    if (campaign.creator_id !== user.id) {
      const { data: membership, error: memberError } = await supabase
        .from('campaign_members')
        .select('id')
        .eq('campaign_id', message.campaign_id)
        .eq('user_id', user.id)
        .maybeSingle()

      if (memberError) {
        console.error('Report membership lookup failed:', memberError)
        return NextResponse.json({ error: 'Could not verify membership.' }, { status: 500 })
      }

      if (!membership) {
        return NextResponse.json({ error: 'Only squad members can report messages.' }, { status: 403 })
      }
    }

    const { data: report, error: insertError } = await supabase
      .from('message_reports')
      .insert({
        message_id: message.id,
        campaign_id: message.campaign_id,
        reporter_id: user.id,
        reported_user_id: message.user_id,
        reason,
        details: cleanDetails,
        status: 'open',
      })
      .select('id, status')
      .single()

    if (insertError) {
      if (insertError.code === '23505') {
        return NextResponse.json(
          { error: 'You have already reported this message.' },
          { status: 409 }
        )
      }
      console.error('Report insert failed:', insertError)
      return NextResponse.json({ error: 'Could not submit report.' }, { status: 500 })
    }

    return NextResponse.json({ report }, { status: 201 })
  } catch (err) {
    console.error('Unexpected report error:', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
