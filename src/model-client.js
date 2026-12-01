import { translate } from './language.js'

const model = 'time-language'

export async function requestModelTranslation(english, signal, request = fetch) {
  try {
    const models = await request('/v1/models', {
      cache: 'no-store',
      signal: AbortSignal.any([signal, AbortSignal.timeout(1200)]),
    })
    if (!models.ok) return null
    const list = await models.json()
    if (!list.data?.some(({ id }) => id === model) || signal.aborted) return null

    const response = await request('/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: [{ role: 'user', content: english }] }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(180_000)]),
    })
    if (!response.ok) return null
    const completion = await response.json()
    const content = completion.choices?.[0]?.message?.content
    if (typeof content !== 'string' || signal.aborted) return null
    const text = content.trim()
    if (!translate(text, 'to-english').text) return null
    return { text, approximate: completion.time_language?.approximate === true }
  } catch {
    return null
  }
}
