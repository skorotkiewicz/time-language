import { useState } from 'preact/hooks'
import { lessons } from './content.js'
import { Icon } from './icons.jsx'
import { lexicon } from './lexicon.js'
import { alphabet, digits, fromScript, numberWords, repeatMark, timeSigns } from './script.js'
import { Script } from './translator.jsx'

const progressKey = 'time-language-lessons-v1'
const filters = ['All', ...new Set(lexicon.map(({ type }) => type))]
const sortedWords = [...lexicon].sort((a, b) => a.time.localeCompare(b.time))

function loadProgress() {
  try {
    const value = JSON.parse(localStorage.getItem(progressKey))
    return Array.isArray(value) ? value.filter((index) => Number.isInteger(index) && index >= 0 && index < lessons.length) : []
  } catch {
    return []
  }
}

export function Learn({ onTry }) {
  const [active, setActive] = useState(0)
  const [answer, setAnswer] = useState(null)
  const [completed, setCompleted] = useState(loadProgress)
  const lesson = lessons[active]

  function select(index) {
    setActive(index)
    setAnswer(null)
  }

  function check(index) {
    setAnswer(index)
    if (index !== lesson.quiz.answer || completed.includes(active)) return
    const next = [...completed, active]
    setCompleted(next)
    try {
      localStorage.setItem(progressKey, JSON.stringify(next))
    } catch {
      // The current session can still show progress when storage is disabled.
    }
  }

  return (
    <section class="study-page section" aria-labelledby="learn-heading">
      <div class="page-heading">
        <h1 id="learn-heading">Learn Time Language</h1>
        <p>Learn to read the glyphs and build your own sentences.</p>
      </div>
      <div class="learn-layout">
        <aside class="lesson-list" aria-label="Lessons">
          <div class="lesson-progress">
            <span>{completed.length} of {lessons.length} lessons complete</span>
            <progress aria-label="Lesson progress" max={lessons.length} value={completed.length} />
          </div>
          {lessons.map(({ title }, index) => (
            <button type="button" key={title} aria-current={index === active ? 'step' : undefined} onClick={() => select(index)}>
              <span class="lesson-number">{completed.includes(index) ? <Icon name="check" size={16} /> : index + 1}</span> {title}
            </button>
          ))}
        </aside>
        <article class="lesson-card" aria-labelledby="lesson-title">
          <h2 id="lesson-title">{lesson.title}</h2>
          <p>{lesson.intro}</p>
          <ul class="lesson-notes">{lesson.notes.map((note) => <li key={note}>{note}</li>)}</ul>
          {active === 0 && <a class="text-link" href="#script">Open the script key <Icon name="arrow" size={16} /></a>}
          <div class="lesson-examples">
            {lesson.examples.map(([time, english]) => (
              <button type="button" key={time} onClick={() => onTry(time, 'to-english')} title="Open in translator">
                <Script>{time}</Script>
                <span class="example-latin">{time}</span>
                <span class="example-english">{english}</span>
              </button>
            ))}
          </div>
          <div class="quiz">
            <h3>{lesson.quiz.prompt}</h3>
            <div class="quiz-choices">
              {lesson.quiz.choices.map((choice, index) => (
                <button type="button" key={choice} aria-pressed={answer === index}
                  class={answer === index ? (index === lesson.quiz.answer ? 'correct' : 'incorrect') : ''} onClick={() => check(index)}>
                  {choice}
                </button>
              ))}
            </div>
            <div class="quiz-footer">
              <p aria-live="polite">{answer === null ? '' : answer === lesson.quiz.answer ? 'Correct!' : 'Try again.'}</p>
              {answer === lesson.quiz.answer && (active + 1 < lessons.length
                ? <button class="primary-button" type="button" onClick={() => select(active + 1)}>Next lesson <Icon name="arrow" size={16} /></button>
                : <a class="primary-button" href="#lexicon">Browse the lexicon <Icon name="arrow" size={16} /></a>)}
            </div>
          </div>
        </article>
      </div>
    </section>
  )
}

export function Lexicon({ onTry }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const needle = fromScript(query.trim()).toLowerCase()
  const numeral = /^\d+$/.test(needle) ? numberWords[Number(needle)] : undefined
  const results = sortedWords.filter(({ time, english, type, plural, past, ongoing, third, object, possessive }) =>
    (filter === 'All' || type === filter) &&
    (time === numeral ||
      [time, english, plural, past, ongoing, third, object, possessive].some((word) => word?.toLowerCase().includes(needle))),
  )

  return (
    <section class="study-page section" aria-labelledby="lexicon-heading">
      <div class="page-heading">
        <h1 id="lexicon-heading">Lexicon</h1>
        <p>Look up words in English, Latin spelling, or the Time script.</p>
      </div>
      <div class="lexicon-controls">
        <label class="lexicon-search"><Icon name="search" size={20} /><span class="sr-only">Search words</span>
          <input type="search" class="time-input" placeholder="Search words…" value={query} onInput={(event) => setQuery(event.currentTarget.value)} />
        </label>
        <label class="lexicon-filter"><span class="sr-only">Word category</span><select value={filter} onChange={(event) => setFilter(event.currentTarget.value)}>
          {filters.map((category) => <option key={category} value={category}>{category === 'All' ? 'All categories' : category}</option>)}
        </select></label>
      </div>
      <p class="result-count" aria-live="polite">{results.length} {results.length === 1 ? 'entry' : 'entries'}</p>
      <div class="lexicon-grid">
        {results.map(({ time, english, type }) => (
          <button type="button" class="word-card" key={time} onClick={() => onTry(time, 'to-english')} title="Open in translator">
            <Script>{time}</Script>
            <span class="word-details"><strong>{time}</strong><span>{english}</span></span>
            <span class="word-type">{type}</span>
          </button>
        ))}
      </div>
      {!results.length && <div class="empty-state">No words found. Try a different spelling or category.</div>}
    </section>
  )
}

export function ScriptKey({ onTry }) {
  return (
    <section class="study-page section" aria-labelledby="script-heading">
      <div class="page-heading">
        <h1 id="script-heading">Script key</h1>
        <p>Read left to right. Spaces separate words. Punctuation keeps its usual form.</p>
      </div>
      <h2 class="key-heading">Time signs</h2>
      <p class="key-description">A dotted ring at the beginning of a clause tells you when it happens. In this script, the dots always go to the right of the ring. The present sign is optional.</p>
      <div class="time-signs">
        {timeSigns.map(({ word, label, dots }) => (
          <button type="button" class="time-sign" key={word} onClick={() => onTry(word + ' mi tek.', 'to-english')} title="Translate a sentence with this sign">
            <Script>{word}</Script><strong>{label}</strong><span>{word} · {dots} {dots === 1 ? 'dot' : 'dots'}</span>
          </button>
        ))}
      </div>
      <h2 class="key-heading">Alphabet</h2>
      <div class="alphabet-grid">
        {[...alphabet].map((letter) => <div class="alphabet-cell" key={letter}><Script>{letter}</Script><span>{letter}</span></div>)}
      </div>
      <h2 class="key-heading">Repeat mark</h2>
      <p class="key-description">Add one tick for each extra copy of the preceding letter. In <code>avii</code>, one tick stands in for the second <code>i</code>.</p>
      <p class="script-example">
        <span class="script" aria-hidden="true">{repeatMark}</span><span>Repeat</span>
        <Script>avii</Script><span>avii · tomorrow</span>
      </p>
      <h2 class="key-heading">Numerals</h2>
      <p class="key-description">Zero is a diamond. The higher bar carries strokes worth one each. A second bar adds five. Read multi-digit numbers in decimal order.</p>
      <div class="alphabet-grid">
        {[...digits].map((digit) => <div class="alphabet-cell" key={digit}><Script>{digit}</Script><span>{digit} · {numberWords[Number(digit)]}</span></div>)}
      </div>
      <p class="key-description">You can paste glyphs into this app’s translator or use the glyph keyboard. Latin spelling works in any app.</p>
      <a class="text-link" href="#learn">Start the first lesson <Icon name="arrow" size={16} /></a>
    </section>
  )
}
