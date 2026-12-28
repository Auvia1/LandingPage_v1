import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ease, land, mix } from './ease.js'
import { Wordmark } from './parts.jsx'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
// every pour gets its own canvas: one whose drawing context was closed cannot be used again
const sheet = (className, parent) => parent.appendChild(Object.assign(document.createElement('canvas'), { className, ariaHidden: 'true' }))
const sized = (canvas, w, h) => { const d = Math.min(devicePixelRatio, 2); canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); return d }
/** Where the text's own box is; the wordmark's line height is not the font's. */
const spot = (el, tall) => { const b = el.getBoundingClientRect(), em = parseFloat(getComputedStyle(el).fontSize); return { x: b.left, y: b.top + (b.height - tall * em) / 2, em } }

const POUR = 1.7, REST = 0.35, MOVE = 0.9
const LATE = 1200 // on a slow connection the page is worth more than the pour
let poured = false // once per visit

/** The logo in the menu. On arrival it is poured large in the middle of the page and shrinks into place, or straight into the menu on a phone, where the page must show at once; pointing at it pours it again. */
export function LiquidLogo() {
  const mark = useRef(null), again = useRef(() => {})
  const [opening] = useState(() => !poured && !calm() && scrollY < 40 && !location.hash)
  const [busy, setBusy] = useState(opening && innerWidth >= 760)
  useLayoutEffect(() => {
    let frame, liquid, canvas, gone = false
    const word = mark.current.firstChild
    const clear = () => { cancelAnimationFrame(frame); liquid?.close(); liquid = null; canvas?.remove(); canvas = null }
    const done = () => { clear(); if (!gone) setBusy(false) }
    const start = async (big) => {
      const asked = performance.now(), target = canvas = big ? sheet('liquid-sheet', document.body) : sheet('liquid-small', mark.current)
      const { openLiquid } = await import('./liquid.js'), made = await openLiquid(target)
      if (gone || canvas !== target) return made.close()
      liquid = made
      if (big && performance.now() - asked > LATE) return done()
      const begun = performance.now()
      const run = (now) => {
        const t = (now - begun) / 1000, small = spot(word, liquid.tall)
        if (big) {
          const d = sized(target, innerWidth, innerHeight), em = Math.min(innerWidth * 0.68 / liquid.wide, 250), k = ease(t, POUR + REST, POUR + REST + MOVE)
          const large = { x: (innerWidth - em * liquid.wide) / 2, y: (innerHeight - em * liquid.tall) / 2, em }, a = Object.fromEntries(['x', 'y', 'em'].map((n) => [n, mix(large[n], small[n], k) * d]))
          liquid.draw({ ...a, pour: t / POUR, seconds: t, gloss: 1 - ease(k, 0.5, 1), from: Math.max(2.4, (innerHeight / 2) / em + 0.5) })
          target.style.backgroundColor = `rgb(221 228 218 / ${1 - land(t, POUR + REST, POUR + REST + MOVE)})`
          if (t > POUR + REST + MOVE) return done()
        } else {
          const b = target.getBoundingClientRect(), d = sized(target, b.width, b.height)
          liquid.draw({ x: (small.x - b.left) * d, y: (small.y - b.top) * d, em: small.em * d, pour: t / 1.3, seconds: t, gloss: 1 - ease(t, 1, 1.5), from: 1.7 })
          if (t > 1.5) return done()
        }
        frame = requestAnimationFrame(run)
      }
      if (!big) setBusy(true)
      frame = requestAnimationFrame(run)
    }
    again.current = () => { if (!canvas && !calm()) start(false).catch(done) }
    const skip = () => { if (canvas) done() }
    if (opening) { poured = true; start(innerWidth >= 760).catch(done); addEventListener('wheel', skip, { once: true, passive: true }); addEventListener('touchmove', skip, { once: true, passive: true }); addEventListener('keydown', skip, { once: true }) }
    return () => { gone = true; clear(); removeEventListener('wheel', skip); removeEventListener('touchmove', skip); removeEventListener('keydown', skip) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span className={`liquid ${busy ? 'liquid-on' : ''}`} ref={mark} onPointerEnter={(e) => e.pointerType === 'mouse' && again.current()}><Wordmark /></span>
  )
}

/** The large wordmark at the end of the page: poured when it is reached, and it ripples under the pointer. */
export function LiquidMark() {
  const box = useRef(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (calm()) return
    let liquid, frame, canvas, opening = false, gone = false, seen = false, begun = 0, before = 0, push = 0, ripple = 0
    const run = (now) => {
      frame = 0
      if (!seen || !liquid) return
      begun ||= now
      const dt = Math.min(0.05, (now - before) / 1000); before = now
      const b = canvas.getBoundingClientRect(), d = sized(canvas, b.width, b.height), at = spot(box.current.firstChild, liquid.tall), t = (now - begun) / 1000
      push *= Math.exp(-dt * 3); ripple += (push - ripple) * (1 - Math.exp(-dt * 5))
      liquid.draw({ x: (at.x - b.left) * d, y: (at.y - b.top) * d, em: at.em * d, pour: t / 2.1, seconds: now / 1000, ripple: ripple + 0.0045 * ease(t, 1.5, 3) })
      frame = requestAnimationFrame(run)
    }
    const eye = new IntersectionObserver(([e]) => {
      seen = e.intersectionRatio > 0.25
      if (seen && !opening) { opening = true; canvas = sheet('', box.current); import('./liquid.js').then(({ openLiquid }) => openLiquid(canvas, { ink: '#1b3d22', ink2: '#86b52e' })).then((l) => { if (gone) return l.close(); liquid = l; setOn(true); frame ||= requestAnimationFrame(run) }).catch(console.error) }
      if (seen && liquid && !frame) frame = requestAnimationFrame(run)
    }, { threshold: [0, 0.25, 0.5] })
    eye.observe(box.current)
    const point = (e) => { if (e.pointerType === 'mouse') push = Math.min(0.014, push + Math.hypot(e.movementX, e.movementY) * 0.0002) }
    const el = box.current; el.addEventListener('pointermove', point)
    return () => { gone = true; cancelAnimationFrame(frame); eye.disconnect(); liquid?.close(); canvas?.remove(); el.removeEventListener('pointermove', point) }
  }, [])
  return <span className={`liquid liquid-large ${on ? 'liquid-on' : ''}`} ref={box}><Wordmark /></span>
}
