import type { ModerationResult } from './chat-moderation'

const OPENAI_MODERATION_URL = 'https://api.openai.com/v1/moderations'
const OPENAI_MODERATION_MODEL = 'omni-moderation-latest'
const REQUEST_TIMEOUT_MS = 3500

const AI_BLOCKED_REASON =
  'This message was flagged by our automated safety check and could not be sent.'

const AI_UNAVAILABLE_REASON =
  'Safety check is temporarily unavailable. Please try again in a moment.'

export interface AIModerationOptions {
  apiKey?: string
  failClosed?: boolean
  fetchFn?: typeof fetch
  timeoutMs?: number
}

interface OpenAIModerationResponse {
  results?: Array<{
    flagged?: boolean
    categories?: Record<string, boolean>
  }>
}

function getFlaggedCategories(categories: Record<string, boolean> | undefined): string[] {
  if (!categories) return []
  return Object.entries(categories)
    .filter(([, flagged]) => flagged === true)
    .map(([name]) => name)
}

export async function runAIModeration(
  content: string,
  options: AIModerationOptions = {}
): Promise<ModerationResult> {
  const apiKey = options.apiKey ?? process.env.OPENAI_API_KEY
  if (!apiKey) {
    return { allowed: true }
  }

  const failClosed = options.failClosed ?? process.env.AI_MODERATION_FAIL_CLOSED === 'true'
  const fetchFn = options.fetchFn ?? fetch
  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS

  try {
    const response = await fetchFn(OPENAI_MODERATION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODERATION_MODEL,
        input: content,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    })

    if (!response.ok) {
      console.error('AI moderation request failed with status:', response.status)
      return failClosed
        ? {
            allowed: false,
            category: 'safety_violation',
            rule: 'ai_unavailable',
            reason: AI_UNAVAILABLE_REASON,
          }
        : { allowed: true }
    }

    const data = (await response.json()) as OpenAIModerationResponse
    const result = data.results?.[0]
    if (!result?.flagged) {
      return { allowed: true }
    }

    const categories = getFlaggedCategories(result.categories)
    const rule = categories.length > 0 ? `ai:${categories.join(',')}` : 'ai:flagged'

    return {
      allowed: false,
      category: 'safety_violation',
      rule: rule.slice(0, 120),
      reason: AI_BLOCKED_REASON,
    }
  } catch (err) {
    console.error('AI moderation error:', err)
    return failClosed
      ? {
          allowed: false,
          category: 'safety_violation',
          rule: 'ai_unavailable',
          reason: AI_UNAVAILABLE_REASON,
        }
      : { allowed: true }
  }
}
