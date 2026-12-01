import test from 'node:test'
import assert from 'node:assert/strict'
import { suggestRepeatSpelling, translate } from '../src/language.js'
import { toScript, fromScript } from '../src/script.js'

const pairs = [
  ['Time flows forward.', 'ora vel ren.'],
  ['I will see you.', 'avi mi sir ti.'],
  ['We remember the past.', 'ni mer li esha.'],
  ['Did you hear me?', 'esh ti lun mi ka?'],
  ['She did not find the old book.', 'esh se na fen li toma sen.'],
  ['They are writing three new words.', 've dur tek tri sela-i nova.', 'They are writing 3 new words.'],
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
  for (const [english, roman, scriptEnglish = english] of pairs) {
    const forward = translate(english, 'to-time')
    assert.deepEqual(forward.issues, [], english)
    assert.equal(forward.text, roman, english)
    for (const [input, expected] of [[roman, english], [toScript(roman), scriptEnglish]]) {
      const reverse = translate(input, 'to-english')
      assert.deepEqual(reverse.issues, [], roman)
      assert.equal(reverse.text, expected)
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

test('distinguishes questions about the subject from questions about the object', () => {
  for (const [english, time] of [
    ['Who saw the moon?', 'esh sir li muna sha?'],
    ['Who did you see?', 'esh ti sir sha?'],
    ['What changed?', 'esh zor ma?'],
    ['Who is writing a word?', 'dur tek en sela sha?'],
    ['Why will you not go?', 'avi ti na gan vei?'],
  ]) {
    assert.equal(translate(english, 'to-time').text, time, english)
    assert.equal(translate(toScript(time), 'to-english').text, english, time)
  }
  assert.equal(translate("Didn't you hear me?", 'to-time').text, 'esh ti na lun mi ka?')
  assert.equal(translate("Why won't you go?", 'to-time').text, 'avi ti na gan vei?')
})

test('recognizes names that share a spelling with grammatical words', () => {
  for (const name of ['Ma', 'An', 'Avi']) {
    const english = 'I see @' + name + '.'
    const forward = translate(english, 'to-time')
    assert.equal(translate(toScript(forward.text), 'to-english').text, english)
  }
})

test('looks up English determiners and object pronouns', () => {
  for (const [english, time] of [['a', 'en'], ['an', 'en'], ['me', 'mi'], ['her', 'se']]) {
    assert.equal(translate(english, 'to-time').text, time)
  }
  assert.equal(translate('mi tan per en hora.', 'to-english').text, 'I wait for an hour.')
})

test('encodes each time marker as a different sign and reads explicit present', () => {
  const signs = ['esh', 'enu', 'avi'].map(toScript)
  assert.equal(new Set(signs).size, 3)
  assert.ok(signs.every((sign) => sign.length === 1))
  assert.equal(translate(toScript('enu mi tek.'), 'to-english').text, 'I write.')
})

test('keeps homographic names letter-by-letter and leaves numbers readable', () => {
  const name = toScript('za avi')
  assert.equal(name.length, 'za avi'.length)
  assert.equal(fromScript(name), 'za avi')
  assert.equal(translate('12.5', 'to-time').text, '12.5')
  assert.equal(translate('12.5', 'to-english').text, '12.5')
})

test('all examples and lesson phrases can be opened in the translator', async () => {
  const { examples, lessons } = await import('../src/content.js')
  for (const example of examples) {
    assert.ok(translate(example, 'to-time').text, example)
  }
  for (const lesson of lessons) {
    for (const [time, english] of lesson.examples) {
      assert.equal(translate(toScript(time), 'to-english').text.toLowerCase(), english.toLowerCase(), time)
    }
  }
})

test('repeat ticks expand only letters and accept the old expanded spelling', () => {
  const letter = toScript('i')
  const doubled = toScript('ii')
  const tick = doubled.at(-1)
  assert.ok(tick !== letter, 'doubled letters use a dedicated repeat mark')
  assert.equal(toScript('avii'), toScript('a') + toScript('v') + letter + tick)
  assert.equal(fromScript(toScript('iii')), 'iii')
  assert.equal(fromScript(letter.repeat(2)), 'ii')
  assert.equal(fromScript(tick), tick)
  assert.equal(translate(toScript('avii'), 'to-english').text, 'tomorrow')
})

test('digit glyphs have separate encodings and stand in for spelled numerals', () => {
  const digits = '0123456789'
  const encoded = toScript(digits)
  assert.notEqual(encoded, digits)
  assert.equal(new Set(encoded).size, 10)
  assert.equal(fromScript(encoded), digits)
  assert.equal(fromScript(toScript('12.50')), '12.50')
  assert.equal(toScript('tri'), toScript('3'))
  assert.equal(toScript('dekai'), toScript('10'))
  assert.equal(fromScript(toScript('za tri')), 'za tri')
  assert.equal(translate(toScript('mi hal tri toma-i.'), 'to-english').text, 'I have 3 books.')
})

test('suggests a valid attached tick for a stray space', () => {
  assert.deepEqual(translate("avi '", 'to-english').issues, ["avi '"])
  assert.equal(suggestRepeatSpelling("avi '"), "avi'")
  assert.equal(suggestRepeatSpelling('avi ′'), 'avi′')
  assert.equal(suggestRepeatSpelling("mi sir za an 'a."), "mi sir za an'a.")
  assert.equal(suggestRepeatSpelling("avi'"), null)
  assert.equal(suggestRepeatSpelling("invalid '"), null)
  assert.equal(suggestRepeatSpelling("avi\n'"), null)
})
