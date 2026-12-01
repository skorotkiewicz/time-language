import test from 'node:test'
import assert from 'node:assert/strict'
import { requestModelTranslation } from '../src/model-client.js'

function transport({ listed = true, text = 'ni gan per mela.', approximate = true } = {}) {
  const calls = []
  const fetch = async (path, request) => {
    calls.push([path, request])
    if (path === '/v1/models') {
      return Response.json({ object: 'list', data: listed ? [{ id: 'time-language' }] : [] })
    }
    return Response.json({
      choices: [{ message: { content: text } }],
      time_language: { approximate },
    })
  }
  return { calls, fetch }
}

test('probes for the local translation model and reads valid chat completions', async () => {
  const { calls, fetch } = transport()
  const result = await requestModelTranslation('We need to go shopping.', new AbortController().signal, fetch)
  assert.deepEqual(result, { text: 'ni gan per mela.', approximate: true })
  assert.deepEqual(calls.map(([path]) => path), ['/v1/models', '/v1/chat/completions'])
  assert.deepEqual(JSON.parse(calls[1][1].body), {
    model: 'time-language',
    messages: [{ role: 'user', content: 'We need to go shopping.' }],
  })
})

test('leaves fallback to the rules when the API is missing, declines, or returns invalid Time', async () => {
  const signal = new AbortController().signal
  const missing = transport({ listed: false })
  assert.equal(await requestModelTranslation('We need to go shopping.', signal, missing.fetch), null)
  assert.equal(missing.calls.length, 1)
  for (const text of ['UNSUPPORTED', 'unrecognized time words']) {
    assert.equal(await requestModelTranslation('Example', signal, transport({ text }).fetch), null)
  }
  assert.equal(await requestModelTranslation('Example', signal, async () => { throw new Error('offline') }), null)
})
