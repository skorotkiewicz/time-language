import test from 'node:test'
import assert from 'node:assert/strict'
import { translate } from '../src/language.js'
import { toScript, fromScript } from '../src/script.js'

const pairs = [
  ['Time flows forward.', 'ora vel ren.'],
  ['I will see you.', 'avi mi sir ti.'],
  ['We remember the past.', 'ni mer li esha.'],
  ['Did you hear me?', 'esh ti lun mi ka?'],
  ['She did not find the old book.', 'esh se na fen li toma sen.'],
  ['They are writing three new words.', 've dur tek tri sela-i nova.'],
  ['The children were not running.', 'esh li lina-i na dur rik.'],
  ['Will our friends come home?', 'avi ni-s nara-i ven domi ka?'],
  ['She is ready.', 'se sil vesa.'],
  ['Was I there?', 'esh mi sil thar ka?'],
  ['Where are you going?', 'ti dur gan kai?'],
  ['What did you see?', 'esh ti sir ma?'],
  ['I saw the sun, and you saw the moon.', 'esh mi sir li sola, an esh ti sir li muna.'],
  ['My house is in the city.', 'mi-s doma sil in li urba.'],
  ['I see @Avery.', 'mi sir za avery.'],
  ['I have 12 books.', 'mi hal 12 toma-i.'],
  ['The quiet river', 'li riva shen'],
  ['time', 'ora'],
]

test('taught phrases round-trip through both writing systems', () => {
  for (const [english, roman] of pairs) {
    const forward = translate(english, 'to-time')
    assert.deepEqual(forward.issues, [], english)
    assert.equal(forward.text, roman, english)
    for (const input of [roman, toScript(roman)]) {
      const reverse = translate(input, 'to-english')
      assert.deepEqual(reverse.issues, [], roman)
      assert.equal(reverse.text, english)
    }
  }
})

test('normalizes contractions, whitespace, and punctuation', () => {
  assert.equal(translate(' She   didn’t see me !\nI will go. ', 'to-time').text, 'esh se na sir mi!\navi mi gan.')
})

test('preserves script text around numbers, hyphens, and punctuation', () => {
  const roman = 'avi mi fen 12.5 toma-i, an ti na vel ka?\nora!'
  assert.equal(fromScript(toScript(roman)), roman)
  assert.notEqual(toScript(roman), roman)
})

test('flags unsupported English and invalid Time grammar', () => {
  for (const [input, direction] of [
    ['I understand quantum mechanics.', 'to-time'],
    ['I see time. Invent a wormhole.', 'to-time'],
    ['I will saw you.', 'to-time'],
    ['mi ka sir ti.', 'to-english'],
    ['esh esh mi sir ti.', 'to-english'],
    ['mi sir ti $', 'to-english'],
  ]) {
    const result = translate(input, direction)
    assert.equal(result.text, '', input)
    assert.ok(result.issues.length, input)
  }
  assert.deepEqual(translate('  ', 'to-time'), { text: '', issues: [] })
})
