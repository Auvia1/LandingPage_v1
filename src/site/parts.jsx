import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigationType } from 'react-router-dom'
import { motion, useTransform } from 'motion/react'
import { Pause, Play } from 'lucide-react'
import nexov from './nexov.svg?raw' // the plain HTML pages use the same file
import { calls, progress, seek, stop, toggle, useCall } from './sound.js'

export const LANG = { en: 'English', hi: 'Hindi', te: 'Telugu', ta: 'Tamil', kn: 'Kannada', ml: 'Malayalam', bn: 'Bengali', pa: 'Punjabi', mr: 'Marathi', gu: 'Gujarati', or: 'Odia' }
export const EASE = [0.22, 1, 0.36, 1]

export function Head({ title, path }) {
  const how = useNavigationType()
  useEffect(() => { // arriving: go to the section in the address, else the top (Back keeps its place). Leaving: hang up.
    document.querySelector('link[rel=canonical]').href = `https://www.nexovai.in${path}` // phones share this address
    const target = document.getElementById(location.hash.slice(1))
    if (target) target.scrollIntoView({ behavior: 'instant' })
    else if (how === 'PUSH') scrollTo({ top: 0, behavior: 'instant' })
    return stop
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <title>{title}</title> // the rest of the head is in index.html and auvia.html, where link previews can read it
}

export const NexovLogo = () => { const id = useId(); return <span dangerouslySetInnerHTML={{ __html: nexov.replaceAll('nexov-ai', id) }} /> } // each needs its own green, or the footer's changes with the menu's

export const AuviaLogo = () => (
  <svg className="auvia-logo" viewBox="0 0 841 212" role="img" aria-label="AUVIA" fill="currentColor">
    <g transform="translate(-30 -22)">
      <path d="M30 212V120A98 98 0 0 1 226 120V212A22 22 0 0 1 182 212V120A54 54 0 0 0 74 120V212A22 22 0 0 1 30 212Z" />
      <circle className="logo-dot" cx="128" cy="158" r="27" />
    </g>
    <path transform="translate(268 41) scale(1.354)" d="M13.38 91.88L50.38 9.88A7 7 0 0 0 37.62 4.12L0.62 86.12A7 7 0 0 0 13.38 91.88ZM37.62 9.88L74.62 91.88A7 7 0 0 0 87.38 86.12L50.38 4.12A7 7 0 0 0 37.62 9.88ZM23 66L65 66A7 7 0 0 0 65 52L23 52A7 7 0 0 0 23 66ZM105 7A7 7 0 0 1 119 7V58A24 24 0 0 0 167 58V7A7 7 0 0 1 181 7V58A38 38 0 0 1 105 58ZM197.59 9.81L233.59 91.81A7 7 0 0 0 246.41 86.19L210.41 4.19A7 7 0 0 0 197.59 9.81ZM246.41 91.81L282.41 9.81A7 7 0 0 0 269.59 4.19L233.59 86.19A7 7 0 0 0 246.41 91.81ZM302 7L302 89A7 7 0 0 0 316 89L316 7A7 7 0 0 0 302 7ZM348.38 91.88L385.38 9.88A7 7 0 0 0 372.62 4.12L335.62 86.12A7 7 0 0 0 348.38 91.88ZM372.62 9.88L409.62 91.88A7 7 0 0 0 422.38 86.12L385.38 4.12A7 7 0 0 0 372.62 9.88ZM358 66L400 66A7 7 0 0 0 400 52L358 52A7 7 0 0 0 358 66Z" />
  </svg>
)

/** A link to a section, another page of ours, or somewhere else. */
const Go = ({ to, ...rest }) => (to.startsWith('/') && !to.includes('.') ? <Link to={to} {...rest} /> : <a href={to} {...(to.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })} {...rest} />)

/** The bar at the top. "Menu" makes the same bar grow into the whole menu. `list` is [name, what it says, picture, where]; the rest are [name, where]. */
export function Nav({ home, logo, links, title, list, more }) {
  const [open, setOpen] = useState(false)
  const [used, setUsed] = useState(false) // the pictures load when the menu is first wanted
  const [on, setOn] = useState(0)
  const box = useRef(null), button = useRef(null)
  useEffect(() => {
    if (!open) return
    const from = scrollY, close = () => setOpen(false)
    const moved = () => { if (Math.abs(scrollY - from) > 80) close() }
    const key = (e) => { if (e.key === 'Escape') { close(); button.current.focus() } }
    const away = (e) => { if (!box.current.contains(e.target)) close() } // a tap or a Tab outside it
    addEventListener('scroll', moved, { passive: true }); addEventListener('keydown', key); addEventListener('focusin', away)
    return () => { removeEventListener('scroll', moved); removeEventListener('keydown', key); removeEventListener('focusin', away) }
  }, [open])
  const want = () => setUsed(true), leave = () => setOpen(false)
  return (
    <>
      <div className={`nav-dim ${open ? 'nav-dim-on' : ''}`} onClick={leave} />
      <header className={`nav ${open ? 'nav-open' : ''}`} ref={box}>
        <div className="nav-bar">
          <a className="nav-home" href={home} aria-label="Back to top" onClick={leave}>{logo}</a>
          <nav aria-label="Main" inert={open}>{links.map(([name, to]) => <Go key={to} to={to}>{name}</Go>)}</nav>
          <button type="button" className="nav-toggle" ref={button} aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Menu'} onPointerEnter={want} onFocus={want} onClick={() => { want(); setOn(0); setOpen(!open) }}>
            <span><b>Menu</b><b>Close</b></span><i />
          </button>
          <a className="btn btn-nav" href="#demo" onClick={leave}>Book a demo</a>
        </div>
        <div className="menu" id="menu" inert={!open}>
          <div className="menu-in">
            <nav className="menu-list" aria-label={title}>
              <h2>{title}</h2>
              {list.map(([name, , picture, to], i) => (
                <Go key={name} to={to} className={i === on ? 'on' : ''} style={{ '--i': i }} onClick={leave} onFocus={() => setOn(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && setOn(i)}>
                  {name}{used && <img src={`/story/${picture}.webp`} alt="" />}
                </Go>
              ))}
            </nav>
            <nav className="menu-more" aria-label="Explore">
              <h2>Explore</h2>
              {more.map(([name, to], i) => <Go key={name} to={to} style={{ '--i': i + 1 }} onClick={leave}>{name}</Go>)}
            </nav>
            <div className="menu-tile" aria-hidden="true">
              <div>{used && list.map(([name, , picture], i) => <img key={name} className={i === on ? 'on' : ''} src={`/story/${picture}.webp`} alt="" />)}</div>
              <p>{list[on][1]}</p>
            </div>
            <div className="menu-end">
              <Contact />
              <p>{FOLLOW[1].map(([name, to]) => <Go key={name} to={to}>{name}</Go>)}</p>
            </div>
          </div>
        </div>
      </header>
    </>
  )
}

export function PlayButton({ id, name, className = '' }) {
  const { playing, busy } = useCall(id)
  return (
    <button type="button" className={`play ${busy ? 'play-busy' : ''} ${className}`} onClick={() => toggle(id)} aria-label={`${playing || busy ? 'Pause' : 'Play'} ${name}`}>
      {playing || busy ? <Pause fill="currentColor" strokeWidth={0} /> : <Play fill="currentColor" strokeWidth={0} />}
    </button>
  )
}

/** The call's own loudness as bars. The played part is brighter, and dragging moves through the call. */
export function Wave({ id, name, bars = 56 }) {
  const { loaded } = useCall(id)
  const gradient = useId()
  const heights = useMemo(() => {
    const { env } = calls[id], step = env.length / bars
    return Array.from({ length: bars }, (_, i) => {
      const part = env.slice(Math.floor(i * step), Math.max(Math.floor(i * step) + 1, Math.floor((i + 1) * step)))
      return 5 + (part.reduce((a, b) => a + b, 0) / part.length / 99) ** 1.5 * 95
    })
  }, [id, bars])
  const played = useTransform(progress, (p) => (loaded ? p * bars * 5 : 0))
  const [at, setAt] = useState(0)
  useEffect(() => progress.on('change', (p) => loaded && setAt(Math.round(p * 100))), [loaded])
  const drawing = heights.map((h, i) => <rect key={i} x={i * 5 + 1} y={(100 - h) / 2} width="3" height={h} rx="1.5" />)
  return (
    <div className="wave">
      <svg viewBox={`0 0 ${bars * 5} 100`} preserveAspectRatio="none" aria-hidden="true">
        <clipPath id={gradient}><motion.rect x="0" y="0" height="100" style={{ width: played }} /></clipPath>
        <g className="wave-all">{drawing}</g>
        <g className="wave-played" clipPath={`url(#${gradient})`}>{drawing}</g>
      </svg>
      <input type="range" min="0" max="100" value={loaded ? at : 0} onChange={(e) => seek(id, e.target.value / 100)} aria-label={`Position in ${name}`} />
    </div>
  )
}

/** Every line of a call. While it plays, the lines light up as they are spoken. */
export function Lines({ id, names = { a: 'Agent', c: 'Caller' } }) {
  const { loaded, turn, failed } = useCall(id)
  return (
    <ol className="lines">
      {calls[id].turns.map((t, i) => (
        <li key={i} className={`line line-${t.who} ${loaded && !failed ? (i === turn ? 'now' : i > turn ? 'later' : 'said') : ''}`}>
          <span className="line-who">{names[t.who]}</span>
          <p lang={t.lang}>{t.text}</p>
          {t.en && <p className="line-en">{t.en}</p>}
        </li>
      ))}
      {failed && <li className="line-error" role="alert">This clip did not load. Check your connection and press play again.</li>}
    </ol>
  )
}

export const length = (id) => { const s = Math.round(calls[id].secs); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

/** One orchestrated entrance, for the first screen only. */
export const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 26, filter: 'blur(10px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  transition: { duration: 1.1, delay, ease: EASE },
})

export function DemoForm({ endpoint, fields, children }) {
  const [state, setState] = useState('ready') // ready, sending, sent, failed
  async function send(event) {
    event.preventDefault()
    const form = event.currentTarget
    setState('sending')
    try {
      const reply = await fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
      if (!reply.ok) throw new Error(reply.status)
      setState('sent')
    } catch {
      setState('failed')
    }
  }
  if (state === 'sent') return (
    <div className="form form-sent" role="status">
      <h3>We have your message.</h3>
      <p>We will call or write back to arrange the demo.</p>
    </div>
  )
  return (
    <form className="form" onSubmit={send}>
      {children}
      {fields.map(({ name, label, ...input }) => (
        <label key={name} className={`field ${input.rows ? 'field-wide' : ''}`}>
          <span>{label}{!input.required && <small> (optional)</small>}</span>
          {input.rows ? <textarea name={name} {...input} /> : <input name={name} {...input} />}
        </label>
      ))}
      <div className="form-end">
        <button className="btn btn-dark" disabled={state === 'sending'}>{state === 'sending' ? 'Sending' : 'Book a demo'}</button>
        {state === 'failed' && <p role="alert">It did not send. Try again, or email <a href="mailto:nexovai12@gmail.com">nexovai12@gmail.com</a>.</p>}
      </div>
    </form>
  )
}

export const Contact = () => (
  <address>
    <a href="mailto:nexovai12@gmail.com">nexovai12@gmail.com</a>
    <a href="tel:+917993357555">+91 79933 57555</a>
    <span>Hyderabad, Telangana</span>
  </address>
)

export function Footer({ mark, columns }) {
  return (
    <footer className="footer">
      <div className="footer-top">
        {columns.map(([title, links]) => (
          <div key={title}>
            <h3>{title}</h3>
            {links.map(([name, to]) => <Go key={name} to={to}>{name}</Go>)}
          </div>
        ))}
      </div>
      <div className="footer-mark" aria-hidden="true">{mark}</div>
      <p className="footer-end">© 2026 NexovAI</p>
    </footer>
  )
}

export const FOLLOW = ['Follow', [['LinkedIn', 'https://www.linkedin.com/company/nexovai1/'], ['Instagram', 'https://www.instagram.com/nexovai_pvt_limited/']]]
export const LEGAL = ['Legal', [['Privacy', '/privacy.html'], ['Terms', '/terms.html'], ['Data deletion', '/data-deletion.html']]]
