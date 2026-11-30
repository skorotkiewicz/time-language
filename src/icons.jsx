const paths = {
  translate: <><path d="M3 7h15m-4-4 4 4-4 4M21 17H6m4-4-4 4 4 4" /></>,
  book: <><path d="M12 6.5c-2.7-2.2-5.8-2.6-9-1.6v13.6c3.2-1 6.3-.6 9 1.5 2.7-2.1 5.8-2.5 9-1.5V4.9c-3.2-1-6.3-.6-9 1.6Z"/><path d="M12 6.5V20" /></>,
  lexicon: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v18m4-12h5m-5 4h5" /></>,
  key: <><circle cx="7.5" cy="8" r="4.5"/><path d="m11 11.5 9 9m-4-4 2.5-2.5m0 5 2.5-2.5"/></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
  clear: <path d="m6 6 12 12M18 6 6 18"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  arrow: <path d="M5 12h14m-5-5 5 5-5 5"/>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></>,
  keyboard: <><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 14h.1m4 0h8" /></>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.1"/></>,
  spark: <path d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z"/>,
  mark: <><circle cx="10" cy="12" r="6"/><path d="M10 12V3m6 9h3"/><circle cx="21" cy="12" r=".65" fill="currentColor" stroke="none"/></>,
}

export function Icon({ name, size = 20 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
      {paths[name]}
    </svg>
  )
}
