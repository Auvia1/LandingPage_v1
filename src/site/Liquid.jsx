import { useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ease, land, mix } from './ease.js'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
// every pour gets its own canvas: one whose drawing context was closed cannot be used again
const sheet = (className, parent) => parent.appendChild(Object.assign(document.createElement('canvas'), { className, ariaHidden: 'true' }))
const sized = (canvas, w, h) => { const d = Math.min(devicePixelRatio, 2); canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); return d }
/** Where the logo is. An em is its height. */
const spot = (el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, em: b.height } }
/** The logo's colours as the page shows them now. */
const tones = (el) => [getComputedStyle(el).color, ...[...el.querySelectorAll('stop')].map((s) => getComputedStyle(s).stopColor), ...[...el.querySelectorAll('.logo-dot')].map((s) => getComputedStyle(s).fill)].map((c) => c.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255))

const POUR = 1.7, REST = 0.35, MOVE = 0.9
const LATE = 1200 // on a slow connection the page is worth more than the pour
let poured = false // once per visit

/** The logo in the menu. Pointing at it pours it again. With `arrive`, on arrival it is poured large in the middle of the page and shrinks into place, or straight into the menu on a phone, where the page must show at once. */
export function LiquidLogo({ arrive, children }) {
  const mark = useRef(null), again = useRef(() => {})
  const [opening] = useState(() => arrive && !poured && !calm() && scrollY < 40 && !location.hash)
  const [busy, setBusy] = useState(opening && innerWidth >= 760)
  useLayoutEffect(() => {
    let frame, liquid, canvas, gone = false
    const word = mark.current.querySelector('svg')
    const clear = () => { cancelAnimationFrame(frame); liquid?.close(); liquid = null; canvas?.remove(); canvas = null }
    const done = () => { if (!gone) flushSync(() => setBusy(false)); clear() } // at once, or a frame shows no logo at all
    const start = async (big) => {
      const asked = performance.now(), target = canvas = big ? sheet('liquid-sheet', document.body) : sheet('liquid-small', mark.current)
      const { openLiquid } = await import('./liquid.js'), made = await openLiquid(target, word)
      if (gone || canvas !== target) return made.close()
      liquid = made
      if (big && performance.now() - asked > LATE) return done()
      const begun = performance.now()
      const run = (now) => {
        const t = (now - begun) / 1000, small = spot(word), tints = tones(word)
        if (big) {
          const d = sized(target, innerWidth, innerHeight), em = Math.min(innerWidth * 0.68 / liquid.wide, 250), k = ease(t, POUR + REST, POUR + REST + MOVE)
          const large = { x: (innerWidth - em * liquid.wide) / 2, y: (innerHeight - em) / 2, em }, a = Object.fromEntries(['x', 'y', 'em'].map((n) => [n, mix(large[n], small[n], k) * d]))
          liquid.draw({ ...a, tints, pour: t / POUR, seconds: t, gloss: 1 - ease(k, 0.5, 1), from: Math.max(2.4, (innerHeight / 2) / em + 0.5) })
          target.style.backgroundColor = `rgb(221 228 218 / ${1 - land(t, POUR + REST, POUR + REST + MOVE)})`
          if (t > POUR + REST + MOVE) return done()
        } else {
          const b = target.getBoundingClientRect(), d = sized(target, b.width, b.height)
          liquid.draw({ x: (small.x - b.left) * d, y: (small.y - b.top) * d, em: small.em * d, tints, pour: t / 1.3, seconds: t, gloss: 1 - ease(t, 1, 1.5), from: 1.7 })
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
    <span className={`liquid ${busy ? 'liquid-on' : ''}`} ref={mark} onPointerEnter={(e) => e.pointerType === 'mouse' && again.current()}>{children}</span>
  )
}
