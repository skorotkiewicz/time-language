import { useEffect, useState } from 'preact/hooks'
import { Icon } from './icons.jsx'
import { Learn, Lexicon, ScriptKey } from './learning.jsx'
import { Orbit } from './orbit.jsx'
import { Translator } from './translator.jsx'
import './app.css'

const pages = [
  { id: 'translate', label: 'Translate', icon: 'translate' },
  { id: 'learn', label: 'Learn', icon: 'book' },
  { id: 'lexicon', label: 'Lexicon', icon: 'lexicon' },
]

function currentPage() {
  const hash = window.location.hash.slice(1)
  return ['learn', 'lexicon', 'script'].includes(hash) ? hash : 'translate'
}

function Header({ page }) {
  return (
    <header class="site-header">
      <div class="shell header-layout">
        <a href="#translate" class="brand"><span class="brand-mark"><Icon name="mark" size={24} /></span><span>Time Language</span></a>
        <nav class="navigation" aria-label="Main navigation">
          {pages.map(({ id, label, icon }) => (
            <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined}><Icon name={icon} size={17} /> {label}</a>
          ))}
        </nav>
        <a class="script-link" href="#script" aria-current={page === 'script' ? 'page' : undefined}><Icon name="key" size={16} /> Script key</a>
      </div>
    </header>
  )
}

function Hero() {
  return (
    <section class="hero" aria-labelledby="hero-heading">
      <Orbit />
      <div class="hero-content">
        <p class="hero-provenance"><span /> Inspired by <i>The Flash</i></p>
        <h1 id="hero-heading">Time Language</h1>
        <p class="hero-description">A language built around time, written in rings, strokes, and dots.</p>
        <a href="#learn" class="primary-button hero-button"><Icon name="book" size={18} /> Start learning <Icon name="arrow" size={16} /></a>
      </div>
      <p class="orbit-caption"><span /> avi <span class="caption-divider">/</span> future</p>
    </section>
  )
}

function ReferenceLinks() {
  return (
    <div class="reference-links">
      <a href="#learn">
        <span class="reference-icon"><Icon name="book" size={22} /></span>
        <span><strong>Learn the grammar</strong><span>Build your first sentence in six short lessons.</span></span>
        <Icon name="arrow" size={19} />
      </a>
      <a href="#lexicon">
        <span class="reference-icon"><Icon name="lexicon" size={22} /></span>
        <span><strong>Explore the lexicon</strong><span>Find words by meaning, spelling, or glyph.</span></span>
        <Icon name="arrow" size={19} />
      </a>
    </div>
  )
}

export function App() {
  const [page, setPage] = useState(currentPage)
  const [request, setRequest] = useState(null)

  useEffect(() => {
    const onHashChange = () => {
      setPage(currentPage())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  function tryInTranslator(text, direction) {
    setRequest({ text, direction })
    window.location.hash = 'translate'
  }

  return (
    <>
      <a class="skip-link" href="#main-content" onClick={(event) => { event.preventDefault(); document.getElementById('main-content').focus() }}>Skip to content</a>
      <Header page={page} />
      <main class="shell main-content" id="main-content" tabIndex={-1}>
        <div hidden={page !== 'translate'}>
          <Hero />
          <Translator request={request} active={page === 'translate'} />
          <ReferenceLinks />
        </div>
        {page === 'learn' && <Learn onTry={tryInTranslator} />}
        {page === 'lexicon' && <Lexicon onTry={tryInTranslator} />}
        {page === 'script' && <ScriptKey onTry={tryInTranslator} />}
      </main>
      <footer class="site-footer">
        <div class="shell footer-layout">
          <span><Icon name="mark" size={18} /> Time Language</span>
          <p>An original fan language inspired by <i>The Flash</i>.</p>
          <a href="#script">Script key</a>
        </div>
      </footer>
    </>
  )
}
