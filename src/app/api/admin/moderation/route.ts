import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { validateModerationStatusPayload } from '@/lib/chat-validation'

function isServerSupabaseConfigured() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  return Boolean(url && key && !url.includes('placeholder'))
}

async function requireModerator() {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return { error: NextResponse.json({ error: 'Sign in required.' }, { status: 401 }) }
  }

  const { data: moderator, error: modError } = await supabase
    .from('moderators')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (modError) {
    console.error('Moderator check failed:', modError)
    return { error: NextResponse.json({ error: 'Could not verify moderator access.' }, { status: 500 }) }
  }

  if (!moderator) {
    return { error: NextResponse.json({ error: 'Moderator access required.' }, { status: 403 }) }
  }

  return { supabase, user }
}

export async function GET() {
  if (!isServerSupabaseConfigured()) {
    return NextResponse.json({ error: 'Moderation service is not configured.' }, { status: 503 })
  }

  try {
    const auth = await requireModerator()
    if ('error' in auth) return auth.error
    const { supabase } = auth

    const [{ data: reports, error: reportsError }, { data: events, error: eventsError }] =
      await Promise.all([
        supabase
          .from('message_reports')
          .select(
            'id, message_id, campaign_id, reason, details, status, created_at, message:messages(content, created_at), reporter:profiles!reporter_id(id, name, username), reported:profiles!reported_user_id(id, name, username)'
          )
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('moderation_events')
          .select('id, campaign_id, user_id, rule, category, content_snapshot, created_at, profile:profiles!user_id(id, name, username)')
          .order('created_at', { ascending: false })
          .limit(100),
      ])

    if (reportsError || eventsError) {
      console.error('Moderation queue query failed:', reportsError || eventsError)
      return NextResponse.json({ error: 'Could not load moderation queue.' }, { status: 500 })
    }

    return NextResponse.json({
      reports: reports ?? [],
      events: events ?? [],
    })
  } catch (err) {
    console.error('Unexpected moderation GET error:', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  if (!isServerSupabaseConfigured()) {
    return NextResponse.json({ error: 'Moderation service is not configured.' }, { status: 503 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const parsed = validateModerationStatusPayload(body)
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 })
  }

  try {
    const auth = await requireModerator()
    if ('error' in auth) return auth.error
    const { supabase } = auth

    const { data: report, error: updateError } = await supabase
      .from('message_reports')
      .update({ status: parsed.value.status })
      .eq('id', parsed.value.reportId)
      .select('id, status')
      .maybeSingle()

    if (updateError) {
      console.error('Report status update failed:', updateError)
      return NextResponse.json({ error: 'Could not update report status.' }, { status: 500 })
    }

    if (!report) {
      return NextResponse.json({ error: 'Report not found.' }, { status: 404 })
    }

    return NextResponse.json({ report })
  } catch (err) {
    console.error('Unexpected moderation PATCH error:', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
