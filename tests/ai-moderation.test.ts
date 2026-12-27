import test from 'node:test'
import assert from 'node:assert/strict'
import { runAIModeration } from '../src/lib/ai-moderation.ts'

test('allows message when no API key is configured', async () => {
  const result = await runAIModeration('hello team', { apiKey: '' })
  assert.deepEqual(result, { allowed: true })
})

test('allows message when OpenAI moderation returns flagged=false', async () => {
  const fakeFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        results: [{ flagged: false, categories: { 'sexual/minors': false } }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )

  const result = await runAIModeration('Bring extra gloves!', {
    apiKey: 'test-key',
    fetchFn: fakeFetch,
  })
  assert.deepEqual(result, { allowed: true })
})

test('blocks message and records categories when OpenAI flags sexual/minors', async () => {
  const fakeFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        results: [
          {
            flagged: true,
            categories: { 'sexual/minors': true, harassment: false },
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )

  const result = await runAIModeration('subtle abusive text', {
    apiKey: 'test-key',
    fetchFn: fakeFetch,
  })
  assert.equal(result.allowed, false)
  assert.equal(result.category, 'safety_violation')
  assert.equal(result.rule, 'ai:sexual/minors')
})

test('fails open by default when moderation endpoint errors', async () => {
  const fakeFetch: typeof fetch = async () => new Response('boom', { status: 500 })

  const result = await runAIModeration('Bring bags', {
    apiKey: 'test-key',
    failClosed: false,
    fetchFn: fakeFetch,
  })
  assert.deepEqual(result, { allowed: true })
})

test('fails closed when failClosed=true and endpoint throws', async () => {
  const fakeFetch: typeof fetch = async () => {
    throw new Error('timeout')
  }

  const result = await runAIModeration('Bring bags', {
    apiKey: 'test-key',
    failClosed: true,
    fetchFn: fakeFetch,
  })
  assert.equal(result.allowed, false)
  assert.equal(result.rule, 'ai_unavailable')
})
