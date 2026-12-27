import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isValidUuid,
  MAX_MESSAGE_LENGTH,
  MAX_REPORT_DETAILS_LENGTH,
  validateModerationStatusPayload,
  validateReportPayload,
  validateSendPayload,
} from '../src/lib/chat-validation.ts'

const SAMPLE_UUID = '22222222-2222-2222-2222-222222222222'

test('isValidUuid accepts UUIDs and rejects malformed strings', () => {
  assert.equal(isValidUuid(SAMPLE_UUID), true)
  assert.equal(isValidUuid('not-a-uuid'), false)
  assert.equal(isValidUuid(123), false)
  assert.equal(isValidUuid(null), false)
})

test('validateSendPayload trims valid messages and rejects invalid payloads', () => {
  const ok = validateSendPayload({ campaignId: SAMPLE_UUID, content: '  Bring gloves!  ' })
  assert.deepEqual(ok, { ok: true, value: { campaignId: SAMPLE_UUID, content: 'Bring gloves!' } })

  assert.equal(validateSendPayload({ campaignId: 'bad', content: 'hi' }).ok, false)
  assert.equal(validateSendPayload({ campaignId: SAMPLE_UUID, content: '   ' }).ok, false)
  assert.equal(validateSendPayload({ campaignId: SAMPLE_UUID, content: 42 }).ok, false)
  assert.equal(
    validateSendPayload({ campaignId: SAMPLE_UUID, content: 'a'.repeat(MAX_MESSAGE_LENGTH + 1) }).ok,
    false
  )
})

test('validateReportPayload enforces allowlist and details limit', () => {
  const ok = validateReportPayload({
    messageId: SAMPLE_UUID,
    reason: 'grooming',
    details: '  Asked to meet privately  ',
  })
  assert.deepEqual(ok, {
    ok: true,
    value: { messageId: SAMPLE_UUID, reason: 'grooming', details: 'Asked to meet privately' },
  })

  const emptyDetails = validateReportPayload({
    messageId: SAMPLE_UUID,
    reason: 'spam',
    details: '   ',
  })
  assert.deepEqual(emptyDetails, {
    ok: true,
    value: { messageId: SAMPLE_UUID, reason: 'spam', details: null },
  })

  assert.equal(validateReportPayload({ messageId: 'bad', reason: 'spam' }).ok, false)
  assert.equal(validateReportPayload({ messageId: SAMPLE_UUID, reason: 'made_up' }).ok, false)
  assert.equal(
    validateReportPayload({
      messageId: SAMPLE_UUID,
      reason: 'other',
      details: 'x'.repeat(MAX_REPORT_DETAILS_LENGTH + 1),
    }).ok,
    false
  )
})

test('validateModerationStatusPayload restricts statuses to enum', () => {
  const ok = validateModerationStatusPayload({ reportId: SAMPLE_UUID, status: 'resolved' })
  assert.deepEqual(ok, { ok: true, value: { reportId: SAMPLE_UUID, status: 'resolved' } })

  assert.equal(validateModerationStatusPayload({ reportId: 'bad', status: 'open' }).ok, false)
  assert.equal(
    validateModerationStatusPayload({ reportId: SAMPLE_UUID, status: 'deleted' }).ok,
    false
  )
})
