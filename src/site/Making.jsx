import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { calls, loudness, now, toggle, useCall, warm } from './sound.js'
import { EASE, PlayButton } from './parts.jsx'
import Still from './Still.jsx'

export const BUILDS = [
  ['AI voice agents', 'They answer, book, remind and follow up, in eleven languages.'],
  ['AI SaaS and CRM', 'Every lead, call and visit on one board, shaped around your team.'],
  ['Idea to production', 'Bring a sketch. We design it, build it and launch it.'],
  ['Technical foundation', 'Cloud, data, security and payments, ready to grow.'],
]
const COUNT = BUILDS.length + 1, SHORT = ['Start', 'Voice agents', 'SaaS and CRM', 'Idea to production', 'Foundation']
const OPEN = { up: [3.16, 2.9], wide: [3.5, 2.75] } // as in work.js

/** The opening and the four things we build, told with one customer as you scroll. */
export default function Making({ children }) {
  const { loaded, turn, playing, busy } = useCall('home')
  const still = useReducedMotion()
  const box = useRef(null), host = useRef(null), bars = useRef([]), live = useRef(false) // the call is playing, or was stopped partway
  const [step, setStep] = useState(0)
  const [plain, setPlain] = useState(false) // no WebGL: pictures instead
  const [whole, setWhole] = useState(false) // every scene can be drawn, so the stills are not needed
  useEffect(() => { live.current = loaded && (playing || (now() > 0 && now() < calls.home.secs - 0.3)) }, [loaded, playing])

  const goTo = (i) => scrollTo({ top: box.current.offsetTop + ((i + 0.25) / COUNT) * (box.current.offsetHeight - innerHeight), behavior: still ? 'instant' : 'smooth' })

  useEffect(() => {
    let film, frame, gone = false, seen = true, before = performance.now(), at = 0, rest = 0, look = [0, 0], aim = [0, 0]
    import('./work.js').then(async ({ openWork, REST }) => {
      const f = await openWork(host.current, (i) => loudness(i * 0.045), calls.home, '#dde4da')
      if (gone) return f.close()
      film = f; rest = REST; warm('home')
      await f.rest(); if (!gone) setWhole(true)
    }).catch((e) => { console.error(e); if (!gone) setPlain(true) })
    const loop = (time) => {
      frame = requestAnimationFrame(loop)
      const dt = Math.min(0.1, Math.max(0, time - before) / 1000); before = time // a frame can be dated before the page finished starting
      if (!seen || !box.current) return // one frame can still come after the page has changed
      const want = Math.min(Math.max((scrollY - box.current.offsetTop) / (box.current.offsetHeight - innerHeight), 0), 1) * COUNT
      at += (want - at) * (still ? 1 : 1 - Math.exp(-dt * 7))
      const here = Math.min(COUNT - 1, Math.floor(at + 0.27)); setStep(here)
      bars.current.forEach((b, n) => { if (b) b.style.scale = `${Math.min(1, Math.max(0, at - n))} 1` })
      const show = still ? here + rest : at, can = !!film && show <= Math.max(film.upto, 0.5)
      host.current.classList.toggle('story-ready', can)
      if (!can) return
      look = look.map((v, n) => v + (aim[n] - v) * (1 - Math.exp(-dt * 3)))
      film.render(show, still ? 0 : time / 1000, look, live.current ? now() : undefined)
    }
    frame = requestAnimationFrame(loop)
    const point = (e) => { if (e.pointerType === 'mouse') aim = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1] }
    addEventListener('pointermove', point, { passive: true })
    const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting }); eye.observe(box.current)
    return () => { gone = true; cancelAnimationFrame(frame); removeEventListener('pointermove', point); eye.disconnect(); film?.close() }
  }, [still])

  const swap = { initial: { opacity: 0, y: 18, filter: 'blur(6px)' }, animate: { opacity: 1, y: 0, filter: 'blur(0px)' }, exit: { opacity: 0, y: -14, filter: 'blur(6px)' }, transition: { duration: 0.5, ease: EASE } }
  return (
    <section className="story making" ref={box} id="build" aria-label="What we build">
      {BUILDS.map(([name], i) => <i key={name} id={`build-${i + 1}`} className="story-at" style={{ top: `calc(${(i + 1.25) / COUNT} * (100% - 100svh))` }} />)}
      <div className={`story-stage ${step ? '' : 'story-open'}`}>
        {(!whole || plain) && <Still opening={!step && 'nexov'} frame={OPEN} name={`build-${step}`} />}
        <div className="story-world" ref={host} aria-hidden="true" />
        <div className="story-text">
          <AnimatePresence mode="wait" initial={false}>
            {step === 0 ? <motion.div key="open" {...swap}>{children}
              <div className="story-do"><a className="btn btn-dark" href="#demo">Book a demo</a><button type="button" className="btn btn-clear" onClick={() => toggle('home')}>{playing || busy ? 'Pause the call' : 'Hear a call'}</button></div>
            </motion.div>
              : <motion.div key={step} {...swap}><h2>{BUILDS[step - 1][0]}. <span>{BUILDS[step - 1][1]}</span></h2></motion.div>}
          </AnimatePresence>
        </div>
        <div className="story-foot">
          {step === 1 || playing || busy ? <PlayButton id="home" name="a call about a home visit" className="story-play" /> : <i />}
          <p className="story-say">{busy ? 'Starting' : step === 1 ? (loaded ? <HomeLine turn={turn} /> : 'Hear one book a home visit') : playing && <span><span aria-hidden="true">Rohan is on the phone with a voice agent</span><span className="unseen"><HomeLine turn={turn} /></span></span>}</p>
          <ol className="story-steps">
            {SHORT.map((name, i) => (
              <li key={name}><button type="button" aria-label={name} aria-current={i === step ? 'step' : undefined} onClick={() => goTo(i)}><i><b ref={(el) => { bars.current[i] = el }} /></i><span>{name}</span></button></li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

function HomeLine({ turn }) {
  const line = calls.home.turns[Math.max(turn, 0)]
  return <motion.span key={turn} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}><b>{line.who === 'a' ? 'Agent' : 'Caller'}</b> {line.text}</motion.span>
}
