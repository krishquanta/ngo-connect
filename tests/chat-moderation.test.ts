import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isChatReadOnly,
  moderateChatMessage,
  VALID_REPORT_REASONS,
} from '../src/lib/chat-moderation.ts'

test('blocks phone numbers, emails, links, and social handles', () => {
  const samples = [
    'Call me at 9876543210',
    '98 765 43210',
    'my number is +91-98765-43210',
    'test@gmail.com',
    'john [at] gmail [dot] com',
    'https://evil.example/path',
    'check bit.ly/abc123',
    'dm me @priya_123',
    'text me on whatsapp',
    'w.h.a.t.s.a.p.p me',
    'wh4ts4pp me',
    't e l e g r a m me',
    'un number kudu',
    'apna number bhejo',
  ]

  for (const sample of samples) {
    const result = moderateChatMessage(sample)
    assert.equal(result.allowed, false, `Expected blocked: ${sample}`)
    assert.equal(result.category, 'contact_info', `Wrong category for: ${sample}`)
  }
})

test('blocks grooming, secrecy, isolation, and explicit safety violations', () => {
  const samples = [
    "don't tell your parents",
    'keep it our little secret',
    'meet me alone after',
    'come to my place alone',
    'send me a selfie',
    'are you home alone',
    'veetla sollatha',
    'yaarukkum solladhe',
    'mummy papa ko mat batana',
    'akele milo',
    'chupke se aa jao',
    'send nudes',
  ]

  for (const sample of samples) {
    const result = moderateChatMessage(sample)
    assert.equal(result.allowed, false, `Expected blocked: ${sample}`)
    assert.equal(result.category, 'safety_violation', `Wrong category for: ${sample}`)
  }
})

test('handles invisible zero-width characters', () => {
  const obfuscated = 'w\u200Bh\u200Ba\u200Bt\u200Bs\u200Ba\u200Bp\u200Bp me'
  const result = moderateChatMessage(obfuscated)
  assert.equal(result.allowed, false)
  assert.equal(result.category, 'contact_info')
})

test('allows normal volunteer clean-up messages', () => {
  const samples = [
    'Bringing 5 trash bags and gloves!',
    'Meet at Marina lighthouse gate at 7 AM',
    'I will bring cold water for 10 people',
    'See you Saturday near Schmidt Memorial',
    'Should we bring 20 recyclable bags?',
    'Thanks team! Great clean-up today',
    'Meet at gate 2 before 8 am',
    'Let us meet in front of the park entrance',
  ]

  for (const sample of samples) {
    const result = moderateChatMessage(sample)
    assert.equal(result.allowed, true, `Unexpected block for: ${sample} (${result.rule})`)
  }
})

test('enforces read-only status only for completed and cancelled campaigns', () => {
  assert.equal(isChatReadOnly('completed'), true)
  assert.equal(isChatReadOnly('cancelled'), true)
  assert.equal(isChatReadOnly('live'), false)
  assert.equal(isChatReadOnly('scheduled'), false)
  assert.equal(isChatReadOnly('full'), false)
  assert.equal(isChatReadOnly(null), false)
})

test('exposes expected report reason allowlist', () => {
  assert.equal(VALID_REPORT_REASONS.has('grooming'), true)
  assert.equal(VALID_REPORT_REASONS.has('contact_sharing'), true)
  assert.equal(VALID_REPORT_REASONS.has('arbitrary_reason'), false)
})
