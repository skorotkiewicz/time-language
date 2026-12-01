import test from 'node:test'
import assert from 'node:assert/strict'
import { buildDataset, resolveBatch, UNSUPPORTED } from '../ml/prepare-dataset.mjs'
import { translate } from '../src/language.js'

test('dataset is deterministic and holds out both meanings and paraphrases', () => {
  const splits = buildDataset()
  assert.deepEqual(splits, buildDataset())
  assert.ok(splits.train.length >= 700)
  assert.ok(splits.test.some(({ input, time }) => time && translate(input, 'to-time').text === time))
  const owners = new Map()
  for (const [split, rows] of Object.entries(splits)) {
    assert.ok(rows.some(({ target }) => target === UNSUPPORTED), split)
    assert.ok(rows.some(({ target, input }) => target !== UNSUPPORTED && target !== input), split)
    for (const { group, input, target, time } of rows) {
      const keys = ['group:' + group, 'input:' + input.toLowerCase()]
      if (target !== UNSUPPORTED) {
        assert.equal(translate(target, 'to-time').text, time)
        assert.ok(time, target)
        keys.push('meaning:' + time)
      } else {
        assert.equal(time, null)
      }
      for (const key of keys) {
        assert.equal(owners.get(key) ?? split, split, key)
        owners.set(key, split)
      }
    }
  }
})

test('inference distinguishes unsupported output, invalid output, and a valid translation', () => {
  assert.deepEqual(resolveBatch(['We remembered the past yesterday.', UNSUPPORTED, 'not on the map', '', 'I']), [
    { status: 'ok', time: 'esh ni mer li esha eshi.' },
    { status: 'unsupported', time: null },
    { status: 'invalid', time: null },
    { status: 'invalid', time: null },
    { status: 'invalid', time: null },
  ])
})

test('gist training covers paraphrases and holds out the requested shopping sentence', () => {
  const splits = buildDataset()
  for (const [split, rows] of Object.entries(splits)) {
    assert.ok(rows.some(({ mode, time }) => mode === 'gist' && time), split)
    assert.ok(rows.some(({ mode, target }) => mode === 'gist' && target === UNSUPPORTED), split)
  }

  const input = 'I think we need to go shoping'
  assert.ok(!splits.train.some((row) => row.input === input))
  assert.deepEqual(
    splits.test.filter((row) => row.mode === 'gist' && row.input === input)
      .map(({ target, time }) => [target, time]),
    [['We go for food.', 'ni gan per mela.']],
  )
  assert.ok(splits.test.some((row) => row.mode === 'gist'
    && row.input.includes('shopping for a computer') && row.target === UNSUPPORTED))
})
