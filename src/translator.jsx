import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { examples } from './content.js'
import { Icon } from './icons.jsx'
import { suggestRepeatSpelling, translate } from './language.js'
import { requestModelTranslation } from './model-client.js'
import { alphabet, digits, fromScript, repeatMark, timeSigns, toScript } from './script.js'

const maxLength = 1000

export function Script({ children, class: className = '' }) {
  return <span class={'script ' + className} aria-hidden="true">{toScript(children)}</span>
}

function GlyphKeyboard({ onInsert }) {
  return (
    <div class="glyph-keyboard" id="glyph-keyboard" aria-label="Time script keyboard">
      {[...timeSigns.map(({ word }) => word), ...alphabet, ...digits].map((letter) => (
        <button key={letter} type="button" class="key" onClick={() => onInsert(toScript(letter))}>
          <span class="script" aria-hidden="true">{toScript(letter)}</span>
          <span>{letter}</span>
        </button>
      ))}
      <button type="button" class="key" onClick={() => onInsert(repeatMark)}>
        <span class="script" aria-hidden="true">{repeatMark}</span>
        <span>Repeat</span>
      </button>
      <button type="button" class="key space-key" onClick={() => onInsert(' ')}>Space</button>
    </div>
  )
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    const previousFocus = document.activeElement
    const temporary = document.createElement('textarea')
    temporary.value = value
    temporary.setAttribute('readonly', '')
    temporary.style.cssText = 'position:fixed;left:-100vw;top:0'
    document.body.append(temporary)
    temporary.select()
    try {
      return document.execCommand('copy')
    } finally {
      temporary.remove()
      previousFocus?.focus()
    }
  }
}

export function Translator({ request, active = true }) {
  const [direction, setDirection] = useState('to-time')
  const [drafts, setDrafts] = useState({ 'to-time': examples[0], 'to-english': '' })
  const [format, setFormat] = useState('script')
  const [keyboard, setKeyboard] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')
  const [modelAttempt, setModelAttempt] = useState(null)
  const inputRef = useRef(null)
  const timer = useRef(null)
  const toTime = direction === 'to-time'
  const input = drafts[direction]
  const timeInputClass = fromScript(input) === input ? 'time-input' : 'time-input glyph-input'
  const ruleResult = useMemo(() => translate(input, direction), [input, direction])
  const repeatSuggestion = !toTime && ruleResult.issues.length ? suggestRepeatSpelling(input) : null
  const modelInput = active && toTime && ruleResult.issues.length ? input : ''
  const attempt = modelInput && modelAttempt?.input === modelInput ? modelAttempt : null
  const modelResult = attempt?.translation
  const result = modelResult ? { text: modelResult.text, issues: [] } : ruleResult
  const showScript = toTime && format === 'script'
  const output = showScript ? toScript(result.text) : result.text
  const englishLabel = <div class="language-label"><span class="language-tag">EN</span>English</div>
  const timeLabel = <div class="language-label"><span class="language-tag time-tag"><Icon name="mark" size={17} /></span>Time Language</div>

  useEffect(() => {
    setModelAttempt(null)
    if (!modelInput) return
    const controller = new AbortController()
    const timeout = window.setTimeout(async () => {
      setModelAttempt({ input: modelInput, pending: true })
      const translation = await requestModelTranslation(modelInput, controller.signal)
      if (!controller.signal.aborted) setModelAttempt({ input: modelInput, translation })
    }, 500)
    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [modelInput])

  useEffect(() => {
    if (!request) return
    setDirection(request.direction)
    setDrafts((current) => ({ ...current, [request.direction]: request.text }))
  }, [request])

  useEffect(() => {
    setCopyStatus('')
    return () => window.clearTimeout(timer.current)
  }, [input, direction, format])

  function changeInput(text) {
    setDrafts((current) => ({ ...current, [direction]: text.slice(0, maxLength) }))
  }

  function swapLanguages() {
    const next = toTime ? 'to-english' : 'to-time'
    if (result.text) {
      setDrafts((current) => ({ ...current, [next]: (showScript ? output : result.text).slice(0, maxLength) }))
    }
    setDirection(next)
  }

  function insertGlyph(glyph) {
    const field = inputRef.current
    const start = field.selectionStart
    const end = field.selectionEnd
    if (input.length - (end - start) + glyph.length > maxLength) return
    changeInput(input.slice(0, start) + glyph + input.slice(end))
    requestAnimationFrame(() => {
      field.focus()
      field.setSelectionRange(start + glyph.length, start + glyph.length)
    })
  }

  function loadExample(english) {
    changeInput(toTime ? english : toScript(translate(english, 'to-time').text))
  }

  async function copy() {
    let success
    try {
      success = await copyText(output)
    } catch {
      success = false
    }
    setCopyStatus(success ? 'Copied' : 'Copy unavailable')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopyStatus(''), 1800)
  }

  return (
    <section class="translator section" aria-labelledby="translator-heading">
      <div class="section-heading">
        <h2 id="translator-heading">Translator</h2>
        <p>Translate between English and Time Language.</p>
      </div>
      <div class="translator-card">
        <div class="language-bar">
          {toTime ? englishLabel : timeLabel}
          <button type="button" class="swap-button icon-button" aria-label="Swap languages" title="Swap languages" onClick={swapLanguages}>
            <Icon name="translate" size={19} />
          </button>
          {toTime ? timeLabel : englishLabel}
        </div>
        <div class="translation-grid">
          <div class="translation-pane input-pane">
            <label class="sr-only" for="translator-input">{toTime ? 'English input' : 'Time Language input'}</label>
            <textarea id="translator-input" ref={inputRef} value={input} onInput={(event) => changeInput(event.currentTarget.value)}
              placeholder={toTime ? 'Enter English text…' : 'Enter Latin spelling or Time glyphs…'} maxLength={maxLength}
              onKeyDown={(event) => { if (event.key === 'Escape' && keyboard) setKeyboard(false) }}
              class={toTime ? '' : timeInputClass} spellcheck={toTime} autoCapitalize={toTime ? 'sentences' : 'none'} />
            <div class="pane-tools">
              {toTime
                ? <span class="char-count">{input.length} / {maxLength}</span>
                : <button type="button" class="slim-button" aria-expanded={keyboard} aria-controls={keyboard ? 'glyph-keyboard' : undefined}
                    onClick={() => setKeyboard(!keyboard)}><Icon name="keyboard" size={17} /> Glyph keyboard</button>}
              <button type="button" class="icon-button clear-button" title="Clear text" aria-label="Clear text" disabled={!input}
                onClick={() => { changeInput(''); inputRef.current?.focus() }}><Icon name="clear" size={17} /></button>
            </div>
          </div>
          <div class="translation-pane output-pane">
            <div class="output-content" aria-live="polite">
              {attempt?.pending
                ? <p class="placeholder">Checking the local model…</p>
                : result.issues.length > 0
                ? <div class="translation-error">
                    <Icon name="info" size={19} />
                    <div>
                      <strong>Couldn’t translate this yet</strong>
                      <p>Check “{result.issues[0]}” against the <a href="#learn">grammar</a> and <a href="#lexicon">lexicon</a>.</p>
                      {repeatSuggestion && <p>Did you mean <code>{repeatSuggestion}</code>?</p>}
                    </div>
                  </div>
                : output
                  ? <><div class={showScript ? 'script-result' : 'plain-result'}>{showScript ? <Script>{result.text}</Script> : output}</div>
                      {showScript && <div class="roman-result">{result.text}</div>}
                      {modelResult?.approximate && <p class="roman-result">Approximate translation</p>}</>
                  : <p class="placeholder">Your translation appears here.</p>}
            </div>
            <div class="pane-tools">
              {toTime && (
                <div class="format-switch" aria-label="Time Language output format">
                  <button type="button" aria-pressed={format === 'script'} onClick={() => setFormat('script')}>Script</button>
                  <button type="button" aria-pressed={format === 'latin'} onClick={() => setFormat('latin')}>Latin</button>
                </div>
              )}
              <button type="button" class="slim-button copy-button" title="Copy translation" disabled={!output} onClick={copy}>
                <Icon name={copyStatus === 'Copied' ? 'check' : 'copy'} size={16} /><span aria-live="polite">{copyStatus || 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>
        {!toTime && keyboard && <GlyphKeyboard onInsert={insertGlyph} />}
      </div>
      <div class="example-strip">
        <span><Icon name="spark" size={15} /> Try a phrase</span>
        <div class="example-list">
          {examples.slice(1).map((english) => <button type="button" key={english} onClick={() => loadExample(english)}>{english}</button>)}
        </div>
      </div>
    </section>
  )
}
