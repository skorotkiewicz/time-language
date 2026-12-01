import { lexicon, nounByTime, pronouns, verbByTime } from './lexicon.js'
import { fromScript } from './script.js'

const forms = (entries, key) =>
  new Map(entries.filter((entry) => entry[key]).map((entry) => [entry[key].toLowerCase(), entry]))
const byType = (type) => lexicon.filter((entry) => entry.type === type)
const bilingual = (type) => ({
  english: forms(byType(type), 'english'),
  time: forms(byType(type), 'time'),
})

const adjectives = bilingual('Adjectives')
const adverbs = bilingual('Adverbs')
const prepositions = bilingual('Prepositions')
const numbers = bilingual('Numbers')
const conjunctions = bilingual('Conjunctions')
const questions = bilingual('Questions')
const greetings = bilingual('Greetings')
const englishNouns = forms(byType('Nouns'), 'english')
const englishPlurals = forms(byType('Nouns'), 'plural')
const subjects = forms(pronouns, 'english')
const objects = forms(pronouns, 'object')
const possessives = forms(pronouns, 'possessive')
const timePronouns = forms(pronouns, 'time')
const tenseByWord = { esh: 'past', enu: 'present', avi: 'future' }
const timeByTense = { past: 'esh', future: 'avi' }
const articleByEnglish = { the: 'li', a: 'en', an: 'en', this: 'di', that: 'da' }
const articleByTime = { li: 'the', en: 'a', di: 'this', da: 'that' }
const auxDo = new Set(['do', 'does', 'did'])
const auxBe = new Set(['am', 'is', 'are', 'was', 'were'])
const endPunctuation = /^[.?!;]$/
const digit = /^\d+(?:\.\d+)?$/

const englishVerbs = new Map()
for (const verb of verbByTime.values()) {
  if (verb.time === 'sil') continue
  for (const form of ['english', 'third', 'past', 'ongoing']) {
    const spelling = verb[form]
    if (!englishVerbs.has(spelling)) englishVerbs.set(spelling, [])
    englishVerbs.get(spelling).push({ verb, form })
  }
}

function lookup(table, word) {
  return Object.hasOwn(table, word) ? table[word] : undefined
}

function properName(name) {
  return { kind: 'name', name, third: true }
}

function pronoun(entry) {
  return { kind: 'pronoun', entry, third: entry.presentBe === 'is', plural: entry.presentBe === 'are' }
}

function noun(entry, plural, determiner, quantity, description) {
  return { kind: 'noun', entry, plural, third: !plural, determiner, quantity, description }
}

function parseEnglishNoun(words, object = false) {
  const role = object ? objects : subjects
  if (words.length === 1 && role.has(words[0])) return pronoun(role.get(words[0]))
  if (words.length === 1 && /^@[a-z]+$/.test(words[0])) return properName(words[0].slice(1))

  const phrase = [...words]
  const head = phrase.pop()
  const plural = englishPlurals.has(head)
  const entry = englishPlurals.get(head) ?? englishNouns.get(head)
  if (!entry) return null

  const article = lookup(articleByEnglish, phrase[0])
  const owner = possessives.get(phrase[0])
  const determiner = article ?? (owner ? owner.time + '-s' : undefined)
  if (determiner) phrase.shift()
  if (plural && ['en', 'di', 'da'].includes(determiner)) return null
  const quantity = numbers.english.get(phrase[0])?.time ?? (digit.test(phrase[0]) ? phrase[0] : undefined)
  if (quantity) phrase.shift()
  const description = phrase.map((word) => adjectives.english.get(word))
  if (description.includes(undefined)) return null
  return noun(entry, plural, determiner, quantity, description)
}

function parseTimeNoun(words) {
  if (words.length === 1 && timePronouns.has(words[0])) return pronoun(timePronouns.get(words[0]))
  if (words.length === 2 && words[0] === 'za' && /^[a-z]+$/.test(words[1])) return properName(words[1])

  const phrase = [...words]
  const article = lookup(articleByTime, phrase[0])
  const owner = phrase[0]?.endsWith('-s') && timePronouns.has(phrase[0].slice(0, -2))
  const determiner = article || owner ? phrase.shift() : undefined
  const quantity = numbers.time.has(phrase[0]) || digit.test(phrase[0]) ? phrase.shift() : undefined
  const head = phrase.shift()
  const plural = head?.endsWith('-i') ?? false
  const entry = nounByTime.get(plural ? head.slice(0, -2) : head)
  if (!entry || (plural && ['en', 'di', 'da'].includes(determiner))) return null
  const description = phrase.map((word) => adjectives.time.get(word))
  if (description.includes(undefined)) return null
  return noun(entry, plural, determiner, quantity, description)
}

function renderNoun(phrase, direction, object = false) {
  if (phrase.kind === 'pronoun') {
    return direction === 'time' ? phrase.entry.time : phrase.entry[object ? 'object' : 'english']
  }
  if (phrase.kind === 'name') {
    return direction === 'time' ? 'za ' + phrase.name : '@' + capitalize(phrase.name)
  }

  const { entry, plural, determiner, quantity, description } = phrase
  if (direction === 'time') {
    return join(determiner, quantity, entry.time + (plural ? '-i' : ''), ...description.map((word) => word.time))
  }
  const descriptors = description.map((word) => word.english)
  const numeral = numbers.time.get(quantity)?.english ?? quantity
  let article = lookup(articleByTime, determiner) ?? timePronouns.get(determiner?.slice(0, -2))?.possessive
  const firstWord = numeral ?? descriptors[0] ?? entry.english
  if (article === 'a' && (/^[aeiou]/.test(firstWord) || firstWord === 'hour')) article = 'an'
  return join(article, numeral, ...descriptors, plural ? entry.plural : entry.english)
}

const readers = { english: parseEnglishNoun, time: parseTimeNoun }

function takeNoun(words, parse, object) {
  for (let count = words.length; count > 0; count--) {
    const phrase = parse(words.slice(0, count), object)
    if (phrase) return { phrase, rest: words.slice(count) }
  }
  return null
}

function parseTail(words, direction, verb, question, subjectGap) {
  const parse = readers[direction]
  const modifiers = []
  const core = takeNoun(words, parse, true)
  let rest = core?.rest ?? words
  const predicate = verb.time === 'sil' && !core && adjectives[direction].get(rest[0])
  if (predicate) rest = rest.slice(1)
  if (['ma', 'sha'].includes(question) && core && !subjectGap) return null
  if (verb.time === 'sil' && !core && !predicate && !rest.length && !question) return null

  while (rest.length) {
    const [word, ...remaining] = rest
    const adverb = adverbs[direction].get(word)
    if (adverb) {
      modifiers.push({ entry: adverb })
      rest = remaining
      continue
    }

    const preposition = prepositions[direction].get(word)
    const target = preposition && takeNoun(remaining, parse, true)
    if (!target) return null
    modifiers.push({ entry: preposition, object: target.phrase })
    rest = target.rest
  }
  return { core: core?.phrase, predicate, modifiers }
}

function renderTail({ core, predicate, modifiers }, direction) {
  return join(
    core && renderNoun(core, direction, true),
    predicate && predicate[direction],
    ...modifiers.map(({ entry, object }) => join(entry[direction], object && renderNoun(object, direction, true))),
  )
}

function beForm(subject, tense) {
  if (subject.kind === 'pronoun') return subject.entry[tense === 'past' ? 'pastBe' : 'presentBe']
  return tense === 'past' ? (subject.plural ? 'were' : 'was') : (subject.plural ? 'are' : 'is')
}

function doForm(subject, tense) {
  return tense === 'past' ? 'did' : subject.third ? 'does' : 'do'
}

function parseEnglishVerb(words, subject, front, question, subjectGap = false) {
  let [head, ...tail] = front ? [front, ...words] : words
  let tense = 'present'
  let negative = false
  let required = subject.third ? 'third' : 'english'
  let ongoing = false
  let verb

  if (head === 'will' || auxDo.has(head) || auxBe.has(head)) {
    if (head === 'will') tense = 'future'
    if (['did', 'was', 'were'].includes(head)) tense = 'past'
    if (auxDo.has(head) && (head !== doForm(subject, tense) || (!front && tail[0] !== 'not'))) return null
    if (auxBe.has(head) && head !== beForm(subject, tense)) return null

    negative = tail[0] === 'not'
    if (negative) tail = tail.slice(1)
    if (auxBe.has(head) || (head === 'will' && tail[0] === 'be')) {
      if (head === 'will') tail = tail.slice(1)
      ongoing = englishVerbs.get(tail[0])?.some(({ form }) => form === 'ongoing') ?? false
      if (!ongoing) verb = verbByTime.get('sil')
    }
    required = ongoing ? 'ongoing' : 'english'
    if (!verb) [head, ...tail] = tail
  }

  if (!verb) {
    const candidates = englishVerbs.get(head) ?? []
    const match = candidates.find(({ form }) => form === required)
      ?? (!front && words[0] === head && candidates.find(({ form }) => form === 'past'))
    if (!match) return null
    if (match.form === 'past') tense = 'past'
    verb = match.verb
  }

  const complement = parseTail(tail, 'english', verb, question, subjectGap)
  return complement && { tense, negative, ongoing, subject: subjectGap ? null : subject, verb, complement, question }
}

function parseEnglishClause(words, punctuation) {
  const interrogative = questions.english.get(words[0])
  const wh = interrogative && interrogative.time !== 'ka' ? interrogative.time : null
  const phrase = wh ? words.slice(1) : words
  const possibleFront = phrase[0]
  const front = (possibleFront === 'will' || auxDo.has(possibleFront) || auxBe.has(possibleFront))
    ? possibleFront : null
  const frontNegative = front && phrase[1] === 'not'
  const body = front ? phrase.slice(frontNegative ? 2 : 1) : phrase
  const verbWords = (start) => frontNegative ? ['not', ...body.slice(start)] : body.slice(start)

  if (['sha', 'ma'].includes(wh)) {
    const clause = parseEnglishVerb(verbWords(0), properName(interrogative.english), front, wh, true)
    if (clause) return clause
  }
  for (let i = 1; i <= body.length; i++) {
    const subject = parseEnglishNoun(body.slice(0, i))
    if (!subject) continue
    const question = wh ?? (front || punctuation === '?' ? 'ka' : null)
    const clause = parseEnglishVerb(verbWords(i), subject, front, question)
    if (clause) return clause
  }
  return null
}

function parseTimeClause(words, punctuation) {
  const time = lookup(tenseByWord, words[0])
  const candidate = words.at(-2) !== 'za' && questions.time.get(words.at(-1))
  const question = candidate?.time ?? null
  if (punctuation === '?' && !question) return null
  const body = words.slice(time ? 1 : 0, question ? -1 : undefined)
  const firstSubjectSize = ['sha', 'ma'].includes(question) ? 0 : 1
  const lastSubjectSize = body.length - 1
  for (let i = firstSubjectSize; i <= lastSubjectSize; i++) {
    const subject = i ? parseTimeNoun(body.slice(0, i)) : null
    if (i && !subject) continue
    const negative = body[i] === 'na'
    const verbStart = i + Number(negative)
    const ongoing = body[verbStart] === 'dur'
    const head = verbStart + Number(ongoing)
    const verb = verbByTime.get(body[head])
    if (!verb || (ongoing && verb.time === 'sil')) continue
    const complement = parseTail(body.slice(head + 1), 'time', verb, question, !subject)
    if (complement) return { tense: time ?? 'present', negative, ongoing, subject, verb, complement, question }
  }
  return null
}

function renderClause(clause, direction) {
  const { tense, subject, negative, ongoing, verb, complement, question } = clause
  const tail = renderTail(complement, direction)
  if (direction === 'time') {
    return join(
      lookup(timeByTense, tense), subject && renderNoun(subject, direction),
      negative && 'na', ongoing && 'dur', verb.time, tail, question,
    )
  }

  const wh = question && question !== 'ka' && questions.time.get(question).english
  const subjectWord = subject ? renderNoun(subject, direction) : wh
  const agreement = subject ?? properName(wh)
  let auxiliary
  let verbWord
  if (tense === 'future') {
    auxiliary = 'will'
    verbWord = ongoing ? 'be ' + verb.ongoing : verb.english
  } else if (verb.time === 'sil' || ongoing) {
    auxiliary = beForm(agreement, tense)
    verbWord = ongoing ? verb.ongoing : ''
  } else if (negative || (question && subject)) {
    auxiliary = doForm(agreement, tense)
    verbWord = verb.english
  } else {
    verbWord = verb[tense === 'past' ? 'past' : agreement.third ? 'third' : 'english']
  }
  if (question && subject) return join(wh, auxiliary, subjectWord, negative && 'not', verbWord, tail)
  return join(subjectWord, auxiliary, negative && 'not', verbWord, tail)
}

function parseFragment(words, source, punctuation) {
  if (punctuation === '?') return null
  const direction = source === 'time' ? 'english' : 'time'
  const greeting = greetings[source].get(words.join(' '))
  if (greeting) return greeting[direction]
  const np = readers[source](words)
  if (np) return renderNoun(np, direction)
  if (words.length !== 1) return null
  if (digit.test(words[0])) return words[0]
  if (source === 'english') {
    const article = lookup(articleByEnglish, words[0])
    if (article) return article
    const object = objects.get(words[0])
    if (object) return object.time
  }
  const entry = lexicon.find((word) => word[source].toLowerCase() === words[0])
  return entry?.[direction]
}

function parseSentence(words, source, punctuation) {
  if (words.length === 1) return parseFragment(words, source, punctuation)
  const direction = source === 'time' ? 'english' : 'time'
  const parse = source === 'time' ? parseTimeClause : parseEnglishClause
  const connectors = conjunctions[source]
  const output = []
  let start = 0
  let lastClause
  for (let end = 0; end <= words.length; end++) {
    const isName = source === 'time' && words[end - 1] === 'za'
    const connector = !isName && connectors.get(words[end])
    if (!connector && end < words.length) continue
    const comma = connector && words[end - 1] === ','
    const part = words.slice(start, comma ? end - 1 : end)
    lastClause = parse(part, connector ? '' : punctuation)
    if (!lastClause) return start === 0 && !connector ? parseFragment(part, source, punctuation) : null
    output.push(renderClause(lastClause, direction) + (comma ? ',' : ''))
    if (connector) output.push(connector[direction])
    start = end + 1
  }
  return output.join(' ') + (lastClause.question && !punctuation ? '?' : '')
}

const contractions = {
  "i'm": 'i am', "you're": 'you are', "he's": 'he is', "she's": 'she is', "it's": 'it is',
  "we're": 'we are', "they're": 'they are', "won't": 'will not', "i'll": 'i will',
  "you'll": 'you will', "he'll": 'he will', "she'll": 'she will', "we'll": 'we will',
  "it'll": 'it will', "they'll": 'they will',
}

function tokenize(line, source) {
  let normalized = line.toLowerCase().replaceAll('’', "'")
  if (source === 'english') {
    normalized = normalized.replace(/\b[a-z]+'[a-z]+\b/g, (word) =>
      lookup(contractions, word) ?? word.replace(/n't$/, ' not'),
    )
  }
  return normalized.match(/@[a-z]+|\d+(?:\.\d+)?|[a-z]+(?:[-'][a-z]+)*|[^\s]/g) ?? []
}

function capitalize(text) {
  return text[0]?.toUpperCase() + text.slice(1)
}

function join(...words) {
  return words.filter(Boolean).join(' ')
}

export function translate(input, direction) {
  const source = direction === 'to-time' ? 'english' : 'time'
  const plain = source === 'time'
    ? fromScript(input.replace(/([a-z\uE000-\uE019])(['’′\uE023]+)/gi, (_, letter, ticks) =>
        letter.repeat(1 + ticks.length),
      ))
    : input
  const originalLines = input.trim().split('\n')
  const issues = []
  const output = plain.trim().split('\n').map((line, index) => {
    const words = tokenize(line, source)
    const sentences = []
    let originalSentences
    let sentenceIndex = 0
    let start = 0
    for (let end = 0; end <= words.length; end++) {
      const punctuation = words[end] ?? ''
      if (punctuation && !endPunctuation.test(punctuation)) continue
      if (!punctuation && start === end) break
      const part = words.slice(start, end)
      const result = parseSentence(part, source, punctuation)
      if (result) {
        const capitalizeEnglish = source === 'time' && (part.length > 1 || punctuation)
        sentences.push((capitalizeEnglish ? capitalize(result) : result) + punctuation)
      } else {
        // Quote the source rather than inserting spaces between parser tokens.
        originalSentences ??= originalLines[index].match(
          /(?:[0-9\uE030-\uE039]\.[0-9\uE030-\uE039]+|[^.?!;])+[.?!;]?|[.?!;]/g,
        ) ?? []
        const excerpt = originalSentences[sentenceIndex]?.trim().slice(0, 100) || punctuation
        issues.push(excerpt)
      }
      sentenceIndex++
      start = end + 1
    }
    return sentences.join(' ')
  })
  return { text: issues.length ? '' : output.join('\n'), issues }
}

export function suggestRepeatSpelling(input) {
  const candidate = input.replace(/([a-z\uE000-\uE019])((?:[ \t\u00A0]*['’′\uE023])+)/gi,
    (_, letter, ticks) => letter + ticks.replace(/\s/g, ''),
  )
  return candidate !== input && translate(candidate, 'to-english').text ? candidate : null
}
