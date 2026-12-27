import { VALID_REPORT_REASONS, type ReportReason } from './chat-moderation.ts'

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const MAX_MESSAGE_LENGTH = 1000
export const MAX_REPORT_DETAILS_LENGTH = 500

export const REPORT_STATUSES = ['open', 'reviewing', 'resolved', 'dismissed'] as const
export type ReportStatus = (typeof REPORT_STATUSES)[number]
export const VALID_REPORT_STATUSES: ReadonlySet<string> = new Set(REPORT_STATUSES)

type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string }

export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value)
}

export function validateSendPayload(
  body: unknown
): ValidationResult<{ campaignId: string; content: string }> {
  const { campaignId, content } = (body ?? {}) as { campaignId?: unknown; content?: unknown }

  if (!isValidUuid(campaignId)) {
    return { ok: false, error: 'Invalid campaign ID.' }
  }
  if (typeof content !== 'string') {
    return { ok: false, error: 'Message content must be text.' }
  }
  const trimmed = content.trim()
  if (trimmed.length === 0) {
    return { ok: false, error: 'Message cannot be empty.' }
  }
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    return { ok: false, error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.` }
  }
  return { ok: true, value: { campaignId, content: trimmed } }
}

export function validateReportPayload(
  body: unknown
): ValidationResult<{ messageId: string; reason: ReportReason; details: string | null }> {
  const { messageId, reason, details } = (body ?? {}) as {
    messageId?: unknown
    reason?: unknown
    details?: unknown
  }

  if (!isValidUuid(messageId)) {
    return { ok: false, error: 'Invalid message ID.' }
  }
  if (typeof reason !== 'string' || !VALID_REPORT_REASONS.has(reason)) {
    return { ok: false, error: 'Please select a valid report reason.' }
  }

  let cleanDetails: string | null = null
  if (details !== undefined && details !== null) {
    if (typeof details !== 'string') {
      return { ok: false, error: 'Report details must be text.' }
    }
    const trimmed = details.trim()
    if (trimmed.length > MAX_REPORT_DETAILS_LENGTH) {
      return {
        ok: false,
        error: `Details must be ${MAX_REPORT_DETAILS_LENGTH} characters or fewer.`,
      }
    }
    cleanDetails = trimmed.length > 0 ? trimmed : null
  }

  return {
    ok: true,
    value: { messageId, reason: reason as ReportReason, details: cleanDetails },
  }
}

export function validateModerationStatusPayload(
  body: unknown
): ValidationResult<{ reportId: string; status: ReportStatus }> {
  const { reportId, status } = (body ?? {}) as { reportId?: unknown; status?: unknown }

  if (!isValidUuid(reportId)) {
    return { ok: false, error: 'Invalid report ID.' }
  }
  if (typeof status !== 'string' || !VALID_REPORT_STATUSES.has(status)) {
    return { ok: false, error: 'Invalid report status.' }
  }
  return { ok: true, value: { reportId, status: status as ReportStatus } }
}
