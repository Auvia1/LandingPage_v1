import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Pause, Play } from 'lucide-react'
import { calls, now, seek, toggle, useCall, warm } from './sound.js'
import { EASE, length } from './parts.jsx'
import Still from './Still.jsx'

const ID = 'journey'
const story = calls[ID], starts = story.scenes.map(([, from]) => from), ends = [...starts.slice(1), story.secs]
const STEPS = {
  call: ['The call', 'AUVIA picks up, listens and finds an open time.'],
  whatsapp: ['The booking', 'The details are on his phone before he hangs up.'],
  consult: ['The consultation', 'The AI scribe drafts the note. The doctor checks it.'],
  lab: ['The lab', 'One label, one record. The report comes back to the same file.'],
  ward: ['The ward', 'His bed and his medicines follow him.'],
  insurance: ['The claim', 'AUVIA reads the papers, fills the claim and finds what is missing.'],
  discharge: ['Going home', 'The summary is ready. The doctor reads it and signs.'],
  followup: ['The follow-up', 'A reminder, the day before his next visit.'],
}
const OPEN = { up: [2.3, 2.3], wide: [2.3, 2.3] } // the first of FRAME in story.js
const NAMES = { a: 'AUVIA', c: 'Kiran', d: 'Dr. Meera Rao', n: 'Nurse', s: 'Insurance desk' }

// Every step gets the same stretch of scrolling, however long it sounds.
const toTime = (share) => { const at = Math.min(Math.max(share, 0), 1) * starts.length, i = Math.min(Math.floor(at), starts.length - 1); return starts[i] + (ends[i] - starts[i]) * (at - i) }
const toShare = (t) => { const i = Math.max(0, starts.findLastIndex((s) => t >= s)); return (i + Math.min(1, (t - starts[i]) / (ends[i] - starts[i]))) / starts.length }

/** One patient, from the first ring to the follow-up. Scrolling moves the story; pressing play lets the sound move it instead. */
export default function Story({ children }) {
  const { playing, busy, loaded, turn, failed } = useCall(ID)
  const still = useReducedMotion()
  const box = useRef(null), host = useRef(null), bars = useRef([]), time = useRef(0), live = useRef(false), hold = useRef(null)
  const [step, setStep] = useState(-1) // -1 is the opening
  const [plain, setPlain] = useState(false) // no WebGL: pictures instead
  const [whole, setWhole] = useState(false) // every scene can be drawn, so the stills are not needed
  useEffect(() => { live.current = playing }, [playing])

  const span = () => box.current.offsetHeight - innerHeight
  const goTo = (t, behavior) => scrollTo({ top: box.current.offsetTop + toShare(t) * span(), behavior })

  useEffect(() => {
    let film, frame, gone = false, seen = true, before = performance.now(), put = null, look = [0, 0], aim = [0, 0]
    import('./story.js').then(async ({ openStory }) => {
      const f = await openStory(host.current, story)
      if (gone) return f.close()
      film = f; hold.current = f.hold; warm(ID)
      await f.rest(); if (!gone) setWhole(true)
    }).catch((e) => { console.error(e); if (!gone) setPlain(true) })

    const loop = (at) => {
      frame = requestAnimationFrame(loop)
      const dt = Math.min(0.1, Math.max(0, at - before) / 1000); before = at // a frame can be dated before the page finished starting
      if (!seen || !box.current) return // one frame can still come after the page has changed
      if (live.current) {
        if (put !== null && Math.abs(scrollY - put) > 6) { toggle(ID); live.current = false; put = null } // someone scrolled: they take over
        else { time.current = now(); goTo(time.current, 'instant'); put = scrollY }
      } else {
        put = null
        const want = toTime((scrollY - box.current.offsetTop) / span())
        time.current += (want - time.current) * (still ? 1 : 1 - Math.exp(-dt * 7))
        if (Math.abs(want - time.current) < 0.005) time.current = want
      }
      const t = time.current, now_ = t < 2.5 && !live.current ? -1 : Math.max(0, starts.findLastIndex((s) => t >= s - 0.01))
      setStep(now_)
      bars.current.forEach((b, i) => { if (b) b.style.scale = `${Math.min(1, Math.max(0, (t - starts[i]) / (ends[i] - starts[i])))} 1` })
      const show = still ? hold.current?.[Math.max(now_, 0)] : t, can = !!film && show <= Math.max(film.upto, 2.5)
      host.current.classList.toggle('story-ready', can)
      if (!can) return
      look = look.map((v, i) => v + (aim[i] - v) * (1 - Math.exp(-dt * 3)))
      film.render(show, still ? {} : { sway: at / 1000, look })
    }
    frame = requestAnimationFrame(loop)
    const point = (e) => { if (e.pointerType === 'mouse') aim = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1] }
    addEventListener('pointermove', point, { passive: true })
    const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen && live.current) toggle(ID) }); eye.observe(box.current)
    return () => { gone = true; cancelAnimationFrame(frame); removeEventListener('pointermove', point); eye.disconnect(); film?.close() }
  }, [still]) // eslint-disable-line react-hooks/exhaustive-deps

  const play = () => {
    if (playing || busy) return toggle(ID)
    const t = time.current > story.secs - 1 ? 0 : time.current
    if (!loaded) toggle(ID)
    if (t > 0.3 || loaded) seek(ID, t / story.secs)
    if (loaded) toggle(ID)
  }
  const jump = (i) => { if (playing) seek(ID, (starts[i] + 0.02) / story.secs); else goTo(hold.current?.[i] ?? starts[i] + (ends[i] - starts[i]) * 0.55, still ? 'instant' : 'smooth') }

  const [title, about] = STEPS[story.scenes[Math.max(step, 0)][0]], line = story.turns[Math.max(turn, 0)], onCall = line.from < starts[1]
  const swap = { initial: { opacity: 0, y: 18, filter: 'blur(6px)' }, animate: { opacity: 1, y: 0, filter: 'blur(0px)' }, exit: { opacity: 0, y: -14, filter: 'blur(6px)' }, transition: { duration: 0.5, ease: EASE } }
  return (
    <section className="story" ref={box} aria-label="One patient, from the first call to the follow-up">
      <div className={`story-stage ${step < 0 ? 'story-open' : ''}`}>
        {(!whole || plain) && <Still opening={step < 0 && 'auvia'} frame={OPEN} name={`still-${Math.max(step, 0)}`} />}
        <div className="story-world" ref={host} aria-hidden="true" />
        <div className="story-text">
          <AnimatePresence mode="wait" initial={false}>
            {step < 0 ? <motion.div key="open" {...swap}>{children}</motion.div>
              : <motion.div key={step} {...swap}><h2>{title}</h2><p>{about}</p></motion.div>}
          </AnimatePresence>
        </div>
        <div className="story-foot">
          <button type="button" className={`play story-play ${busy ? 'play-busy' : ''}`} onClick={play} aria-label={playing || busy ? 'Pause the story' : 'Play the story with sound'}>{playing || busy ? <Pause fill="currentColor" strokeWidth={0} /> : <Play fill="currentColor" strokeWidth={0} />}</button>
          <p className="story-say">
            {failed ? 'The sound did not load. Press play to try again.'
              : busy ? 'Starting' : playing ? <AnimatePresence mode="wait" initial={false}><motion.span key={onCall && turn >= 0 ? 'talk' : turn} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>{turn < 0 ? 'Ringing' : onCall ? <><span aria-hidden="true">Kiran is on the phone with AUVIA</span><span className="unseen">{NAMES[line.who]}: {line.text}</span></> : <><b>{NAMES[line.who]}</b> {line.text}</>}</motion.span></AnimatePresence>
              : <>Play with sound <small>{length(ID)}</small></>}
          </p>
          <ol className="story-steps">
            {story.scenes.map(([key], i) => (
              <li key={key}><button type="button" aria-label={STEPS[key][0]} title={STEPS[key][0]} aria-current={i === step ? 'step' : undefined} onClick={() => jump(i)}><i><b ref={(el) => { bars.current[i] = el }} /></i></button></li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
