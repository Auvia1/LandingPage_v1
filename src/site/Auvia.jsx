import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react'
import { BedDouble, CalendarDays, FileCheck2, FlaskConical, IdCard, IndianRupee, MessagesSquare, Mic, Phone, Pill, Stethoscope, Sunrise, Users } from 'lucide-react'
import Story from './Story.jsx'
import { calls, useCall } from './sound.js'
import { AuviaLogo, Contact, DemoForm, EASE, FOLLOW, Footer, Head, LANG, LEGAL, Lines, Nav, PlayButton, Wave, length } from './parts.jsx'
import { MINUTE, PLANS, answers, monthly, offered } from './price.js'

const swap = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -10 }, transition: { duration: 0.35, ease: EASE } }

const ENDINGS = [
  { id: 'move', lang: 'en', title: 'A change of plan', end: 'Moved to Thursday, 11 AM' },
  { id: 'visit', lang: 'hi', title: 'A new visit', end: 'Booked for 5 PM' },
  { id: 'urgent', lang: 'te', title: 'An emergency', end: 'Handed to clinic staff', names: { a: 'AUVIA', c: 'Caller', s: 'Clinic staff' } },
]

function Ending({ id, lang, title, end, names = { a: 'AUVIA', c: 'Patient' } }) {
  const { loaded, turn } = useCall(id)
  const done = loaded && turn === calls[id].turns.length - 1
  const [open, setOpen] = useState(false)
  if (loaded && !open) setOpen(true) // stays open: closing one card would push the next off a phone's screen
  return (
    <li className={`ending ending-${id}`}>
      <div className="ending-top"><h3>{title}</h3><PlayButton id={id} name={title} /></div>
      <Wave id={id} name={title} bars={48} />
      <p className="ending-meta">{LANG[lang]}, {length(id)}</p>
      {open && <motion.div className="ending-more" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} transition={{ duration: 0.55, ease: EASE }}><Lines id={id} names={names} /></motion.div>}
      <p className={`ending-end ${done ? 'ending-done' : ''}`}>{end}</p>
    </li>
  )
}

const DESKS = [
  [Phone, 'Calls', 'Every call answered, with its summary, transcript and recording.'],
  [MessagesSquare, 'WhatsApp', 'Confirmations, reminders and patient chats from the clinic’s own number.'],
  [CalendarDays, 'Appointments', 'One calendar for the desk, the phone and WhatsApp. Slots or tokens, by doctor.'],
  [Users, 'Patients', 'History, allergies, vitals and documents in one record.'],
  [Stethoscope, 'Consultations', 'Notes, diagnoses and prescriptions.'],
  [Mic, 'AI scribe', 'Listens to the consultation and drafts the note for the doctor to check.'],
  [FlaskConical, 'Laboratory', 'Test orders, samples, results and reports.'],
  [Pill, 'Pharmacy', 'Stock by batch and expiry, purchase orders and dispensing.'],
  [BedDouble, 'Inpatients', 'Wards, beds, admissions and a discharge summary drafted for the doctor.'],
  [FileCheck2, 'Insurance', 'Reads the papers, fills the claim and lists what is still missing.'],
  [IndianRupee, 'Billing', 'Bills, receipts, deposits, refunds and closing the cash.'],
  [Sunrise, 'Morning report', 'Today’s visits, yesterday’s income, low stock and who is away.'],
  [IdCard, 'Staff', 'A sign-in for each person, attendance and doctor timings.'],
]
// Thirteen places along the logo's arch: up the left leg, over the top, down the right leg. In % of the box.
const PLACES = DESKS.map((_, i) => {
  const leg = 0.5, turnLength = Math.PI * 0.42, whole = leg * 2 + turnLength, s = (i / (DESKS.length - 1)) * whole
  if (s < leg) return [8, 92 - s * 100]
  if (s > whole - leg) return [92, 92 - (whole - s) * 100]
  const a = Math.PI - ((s - leg) / turnLength) * Math.PI
  return [50 + 42 * Math.cos(a), 42 - 34 * Math.sin(a)]
})
const TOP = (DESKS.length - 1) / 2

/** The icons walk along the arch, and the one at the top is explained. Pointing at one holds them still and explains it instead. */
function OneLogin() {
  const box = useRef(null)
  const seen = useInView(box, { amount: 0.4 })
  const still = useReducedMotion()
  const [turn, setTurn] = useState(0)
  const [picked, setPicked] = useState(null)
  const at = picked ?? turn % DESKS.length
  const [, name, about] = DESKS[at]
  useEffect(() => {
    if (!seen || still || picked !== null) return
    const next = setInterval(() => setTurn((n) => n + 1), 3200)
    return () => clearInterval(next)
  }, [seen, still, picked])
  useEffect(() => { // a tap has no "pointer leaves", so let go after a while
    if (picked === null || matchMedia('(hover: hover)').matches) return
    const letGo = setTimeout(() => setPicked(null), 7000)
    return () => clearTimeout(letGo)
  }, [picked])
  return (
    <section className="login grainy" id="emr">
      <div className="login-text">
        <h2>One login for the whole clinic.</h2>
        <p>Every desk works from the same patient record.</p>
      </div>
      <div className="arch" ref={box} onPointerLeave={(e) => e.pointerType === 'mouse' && setPicked(null)}>
        {DESKS.map(([Icon, label], i) => {
          const place = (TOP + i - (turn % DESKS.length) + DESKS.length) % DESKS.length
          return (
            <button key={label} type="button" className={`arch-dot ${turn && place === DESKS.length - 1 ? 'arch-new' : ''}`} aria-label={label} aria-pressed={i === at} style={{ left: `${PLACES[place][0]}%`, top: `${PLACES[place][1]}%` }}
              onClick={() => setPicked(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && setPicked(i)} onFocus={(e) => e.target.matches(':focus-visible') && setPicked(i)} onBlur={() => setPicked(null)}>
              <Icon strokeWidth={1.8} />
            </button>
          )
        })}
        <div className="arch-centre" aria-live={picked === null ? 'off' : 'polite'}>
          <AnimatePresence mode="wait" initial={false}><motion.div key={at} {...swap}><h3>{name}</h3><p>{about}</p></motion.div></AnimatePresence>
        </div>
      </div>
    </section>
  )
}

const WEEK = [['Mon', 82], ['Tue', 74], ['Wed', 38], ['Thu', 79], ['Fri', 88], ['Sat', 96]]
const rupees = (n) => `₹${n.toLocaleString('en-IN')}`

function PriceRow({ item, ...input }) {
  return (
    <li>
      <label>
        <input {...input} />
        <span className="module-name">{item.name}<small>{item.about}</small></span>
        <span className="module-price">{rupees(item.price)}</span>
      </label>
    </li>
  )
}

function Prices() {
  const [plan, setPlan] = useState(PLANS[0])
  const [chosen, setChosen] = useState(['calls'])
  const [minutes, setMinutes] = useState(300)
  const [doctors, setDoctors] = useState(1)
  const flip = (id) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]))
  const addons = offered(plan)
  return (
    <section className="block" id="prices">
      <div className="block-head">
        <h2>Take only what you need.</h2>
        <p>Pay for a year and two months are free, talk time aside.</p>
      </div>
      <div className="prices">
        <div>
          <fieldset className="modules"><legend>Plan</legend>
            <ul>{PLANS.map((p) => <PriceRow key={p.id} item={p} type="radio" name="plan" checked={p === plan} onChange={() => setPlan(p)} />)}</ul>
          </fieldset>
          <fieldset className="modules"><legend>Add</legend>
            <ul>{addons.map((m) => <PriceRow key={m.id} item={m} type="checkbox" checked={chosen.includes(m.id)} onChange={() => flip(m.id)} />)}</ul>
          </fieldset>
        </div>
        <div className="total grainy">
          <p>{plan.name}, each month</p>
          <output>{rupees(monthly({ plan, chosen, minutes, doctors }))}</output>
          {answers(plan, chosen) && (
            <label className="slider"><span>Talk time <b>{minutes} minutes, {rupees(minutes * MINUTE)}</b></span>
              <input type="range" min="0" max="2000" step="50" value={minutes} onChange={(e) => setMinutes(+e.target.value)} />
              <small>₹5 a minute, bought ahead. Unused minutes never expire.</small></label>
          )}
          {chosen.includes('scribe') && addons.some((m) => m.id === 'scribe') && (
            <label className="slider"><span>Doctors using the scribe <b>{doctors}</b></span>
              <input type="range" min="1" max="20" value={doctors} onChange={(e) => setDoctors(+e.target.value)} /></label>
          )}
          <p className="total-setup">{plan.setup ? <>Setup, paid once <b>{rupees(plan.setup)}</b></> : 'No setup fee'}</p>
          <a className="btn btn-lime" href="#demo">Book a demo</a>
        </div>
      </div>
    </section>
  )
}

export default function Auvia() {
  return (
    <div className="site auvia" id="top">
      <Head path="/auvia" title="AUVIA: the AI receptionist and EMR for clinics" description="AUVIA answers every patient call, books the visit and keeps records, prescriptions, billing and WhatsApp in one login. Follow one patient from the first call to going home, and see prices." />
      <Nav home="#top" logo={<AuviaLogo />} links={[['Calls', '#calls'], ['Clinic', '#emr'], ['Prices', '#prices']]} other={['NexovAI', '/']} />
      <main>
        <Story>
          <h1>Your front desk never closes.</h1>
          <p>AUVIA answers every patient call, books the visit and keeps the whole clinic on one record.</p>
          <div className="story-do"><a className="btn btn-dark" href="#demo">Book a demo</a></div>
        </Story>

        <section className="block" id="calls">
          <div className="block-head">
            <h2>It knows what to do next.</h2>
            <p>A change of plan, a new visit, an emergency. Urgent calls go straight to your staff.</p>
          </div>
          <ul className="endings">{ENDINGS.map((e) => <Ending key={e.id} {...e} />)}</ul>
        </section>

        <OneLogin />

        <section className="block pair">
          <article className="pair-chat" role="group" aria-label="A patient asks on WhatsApp for Saturday, picks 11:30 AM and gets a confirmation">
            <h3>It answers on WhatsApp too.</h3>
            <p>Patients book, move and cancel in a chat.</p>
          </article>
          <article className="pair-ask">
            <h3>Ask your clinic a question.</h3>
            <p>Type it the way you would say it.</p>
            <div className="ask">
              <p className="ask-q">Why was income low on Wednesday?</p>
              <div className="ask-bars" role="img" aria-label="Income by day, with Wednesday the lowest">{WEEK.map(([d, h]) => <span key={d} className={d === 'Wed' ? 'low' : ''}><i style={{ '--h': h / 100 }} />{d}</span>)}</div>
              <p className="ask-a">Dr. Arjun was on leave, so there were 11 fewer visits.</p>
            </div>
          </article>
        </section>

        <Prices />

        <section className="demo" id="demo">
          <div>
            <h2>Hear it answer for your clinic.</h2>
            <p>Give us your timings and doctors, and we will set up a demo that answers as your front desk.</p>
            <Contact />
          </div>
          <DemoForm endpoint="https://formspree.io/f/xvzvpwyn" fields={[
            { name: 'name', label: 'Name', required: true, autoComplete: 'name' },
            { name: 'clinic', label: 'Clinic or hospital', required: true, autoComplete: 'organization' },
            { name: 'phone', label: 'Phone', type: 'tel', required: true, autoComplete: 'tel' },
            { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email' },
          ]} />
        </section>
      </main>
      <Footer mark={<AuviaLogo />} columns={[['Products', [['AUVIA', '#top'], ['NexovAI', '/']]], FOLLOW, LEGAL]} />
    </div>
  )
}
