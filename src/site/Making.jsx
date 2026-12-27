import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { calls, loudness, now, toggle, useCall } from './sound.js'
import { EASE, PlayButton } from './parts.jsx'

export const BUILDS = [
  ['AI voice agents', 'They answer, book, remind and follow up, in eleven languages.'],
  ['AI SaaS and CRM', 'Software shaped around the way your team already works.'],
  ['Idea to production', 'Bring a sketch. We design it, build it and launch it.'],
  ['Technical foundation', 'Cloud, data, security and payments, ready to grow.'],
]
const COUNT = BUILDS.length + 1

/** The opening and the four things we build, told with one customer as you scroll. `ready` is false while the logo is still pouring. */
export default function Making({ ready, children }) {
  const { loaded, turn, playing } = useCall('home')
  const still = useReducedMotion()
  const box = useRef(null), host = useRef(null), bars = useRef([]), go = useRef(ready), live = useRef(playing)
  const [step, setStep] = useState(0)
  const [plain, setPlain] = useState(false) // no WebGL: pictures instead
  useEffect(() => { go.current = ready }, [ready])
  useEffect(() => { live.current = playing }, [playing])

  const goTo = (i) => scrollTo({ top: box.current.offsetTop + ((i + 0.25) / COUNT) * (box.current.offsetHeight - innerHeight), behavior: still ? 'instant' : 'smooth' })

  useEffect(() => {
    let film, frame, gone = false, seen = true, before = performance.now(), begun = 0, at = 0, rest = 0, look = [0, 0], aim = [0, 0]
    import('./work.js').then(async ({ openWork, REST }) => {
      const f = await openWork(host.current, (i) => loudness(i * 0.045), calls.home, '#dde4da')
      if (gone) return f.close()
      film = f; rest = REST
    }).catch((e) => { console.error(e); if (!gone) setPlain(true) })
    const loop = (time) => {
      frame = requestAnimationFrame(loop)
      const dt = Math.min(0.1, Math.max(0, time - before) / 1000); before = time // a frame can be dated before the page finished starting
      if (!seen || !box.current) return // one frame can still come after the page has changed
      const want = Math.min(Math.max((scrollY - box.current.offsetTop) / (box.current.offsetHeight - innerHeight), 0), 1) * COUNT
      at += (want - at) * (still ? 1 : 1 - Math.exp(-dt * 7))
      const here = Math.min(COUNT - 1, Math.floor(at + 0.27)); setStep(here)
      bars.current.forEach((b, n) => { if (b) b.style.scale = `${Math.min(1, Math.max(0, at - n))} 1` })
      if (!film || !go.current) return
      begun ||= time
      look = look.map((v, n) => v + (aim[n] - v) * (1 - Math.exp(-dt * 3)))
      film.render(still ? here + rest : at, still ? 0 : time / 1000, look, still ? 1 : 1 - (1 - Math.min(1, (time - begun) / 2200)) ** 4, live.current ? now() : undefined)
      host.current.classList.add('story-ready')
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
      <div className={`story-stage ${step ? '' : 'story-open'}`}>
        <div className="story-world" ref={host} aria-hidden="true">{plain && <img src={`/story/build-${step}.webp`} alt="" />}</div>
        <div className="story-text">
          <AnimatePresence mode="wait" initial={false}>
            {step === 0 ? <motion.div key="open" {...swap}>{children}
              <div className="story-do"><a className="btn btn-dark" href="#demo">Book a demo</a><button type="button" className="btn btn-clear" onClick={() => { goTo(1); if (!playing) toggle('home') }}>Hear a call</button></div>
            </motion.div>
              : <motion.div key={step} {...swap}><h2>{BUILDS[step - 1][0]}</h2><p>{BUILDS[step - 1][1]}</p></motion.div>}
          </AnimatePresence>
        </div>
        <div className="story-foot">
          {step === 1 || playing ? <PlayButton id="home" name="a call about a home visit" className="story-play" /> : <i />}
          <p className="story-say">{loaded ? <HomeLine turn={turn} /> : step === 1 && 'Hear one book a home visit'}</p>
          <ol className="story-steps">
            {['The start', ...BUILDS.map(([name]) => name)].map((name, i) => (
              <li key={name}><button type="button" aria-label={name} title={name} aria-current={i === step ? 'step' : undefined} onClick={() => goTo(i)}><i><b ref={(el) => { bars.current[i] = el }} /></i></button></li>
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
