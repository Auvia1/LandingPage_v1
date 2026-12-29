import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { LiquidLogo } from './Liquid.jsx'
import Making, { BUILDS } from './Making.jsx'
import { calls, toggle, useCall } from './sound.js'
import { AuviaLogo, Contact, DemoForm, EASE, FOLLOW, Footer, Head, LANG, LEGAL, Lines, Nav, NexovLogo, PlayButton, Wave, length } from './parts.jsx'

const ROWS = [
  { id: 'clinic', title: 'Answering the front desk', lang: 'en', end: 'Visit booked for 9:30, confirmation on WhatsApp' },
  { id: 'order', title: 'Where is my order?', lang: 'hi', end: 'Order found, arriving by 7 this evening' },
  { id: 'table', title: 'A table for four', lang: 'te', end: 'Table booked for tomorrow at 8' },
  { id: 'payment', title: 'Reminding about a payment', lang: 'hi', end: 'Payment link sent on WhatsApp' },
  { id: 'solar', title: 'Following up a lead', lang: 'te', end: 'Engineer visits tomorrow' },
]

function CallRow({ id, title, lang, end }) {
  const { loaded } = useCall(id)
  return (
    <li className={`row ${loaded ? 'row-open' : ''}`}>
      <div className="row-top">
        <PlayButton id={id} name={title} />
        <h3><button type="button" tabIndex={-1} onClick={() => toggle(id)}>{title}</button></h3>
        <Wave id={id} name={title} bars={60} />
        <span className="row-meta">{LANG[lang]}, {length(id)}</span>
      </div>
      <AnimatePresence initial={false}>
        {loaded && (
          <motion.div className="row-more" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.55, ease: EASE }}>
            <div className="row-in">
              <Lines id={id} />
              <p className="row-end"><span>What came of it</span>{end}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  )
}

const HELLOS = ['en', 'hi', 'te', 'ta', 'kn', 'ml', 'mr', 'bn', 'gu', 'pa', 'or']

function Hello({ lang }) {
  const id = `hello-${lang}`
  const { playing } = useCall(id)
  return (
    <button type="button" className={`hello ${playing ? 'hello-on' : ''}`} onClick={() => toggle(id)} aria-label={`Hear the greeting in ${LANG[lang]}`}>
      <span lang={lang}>{calls[id].turns[0].text}</span>
      <small>{LANG[lang]}</small>
    </button>
  )
}

const MENU = ['They answer, book, remind and follow up.', 'Every lead, call and visit on one board.', 'Bring a sketch. We build and launch it.', 'Cloud, data, security and payments.'].map((say, i) => [BUILDS[i][0], say, `menu-build-${i + 1}`, `#build-${i + 1}`])
const NEEDS = ['Voice agent', 'AUVIA for a clinic', 'CRM or SaaS', 'A new idea', 'Something else']

export default function Nexovai() {
  return (
    <div className="site nexovai" id="top">
      <Head path="/" title="NexovAI: AI voice agents, SaaS and custom software" />
      <Nav home="#top" logo={<LiquidLogo arrive><NexovLogo /></LiquidLogo>} links={[['What we build', '#build'], ['Calls', '#calls'], ['Products', '#products'], ['AUVIA', '/auvia']]} title="What we build" list={MENU} more={[['Calls', '#calls'], ['Languages', '#languages'], ['Products', '#products'], ['AUVIA', '/auvia'], ['Contact', '#demo']]} />
      <main>
        <Making>
          <h1>We build AI <span>that does the work.</span></h1>
          <p>Voice agents, SaaS and custom software, from the first idea to production.</p>
        </Making>

        <section className="block" id="calls">
          <h2>Listen to it work.</h2>
          <ul className="rows">{ROWS.map((r) => <CallRow key={r.id} {...r} />)}</ul>
        </section>

        <section className="languages grainy" id="languages">
          <div className="block-head">
            <h2>One agent, eleven languages.</h2>
            <p>Press a greeting to hear it.</p>
          </div>
          <div className="hellos">{HELLOS.map((l) => <Hello key={l} lang={l} />)}</div>
        </section>

        <section className="block products-block" id="products">
          <h2>Our products.</h2>
          <div className="products">
            <Link to="/auvia" className="product product-auvia">
              <AuviaLogo />
              <h3>The clinic’s front desk and its records, in one login.</h3>
                            <span className="btn btn-dark">See AUVIA</span>
            </Link>
            <a href="#demo" className="product product-collect">
              <h3>AUVIA Collect</h3>
              <p>Calls patients about unpaid bills, politely, and sends the payment link.</p>
              <span className="product-go">Ask about Collect</span>
            </a>
            <a href="#build-1" className="product product-custom">
              <h3>Your own voice agent</h3>
              <p>Your script, your number and your systems.</p>
              <span className="product-go">See what we build</span>
            </a>
          </div>
        </section>

        <section className="demo" id="demo">
          <div>
            <h2>Have an idea? Let’s make it live.</h2>
            <p>Tell us about it. We will tell you how we would build it.</p>
            <Contact />
          </div>
          <DemoForm endpoint="https://formspree.io/f/xnjrzlod" fields={[
            { name: 'name', label: 'Name', required: true, autoComplete: 'name' },
            { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email' },
            { name: 'company', label: 'Company', autoComplete: 'organization' },
            { name: 'phone', label: 'Phone', type: 'tel', autoComplete: 'tel' },
            { name: 'message', label: 'What should it do?', required: true, rows: 4 },
          ]}>
            <fieldset className="chips">
              <legend>What do you need?</legend>
              {NEEDS.map((u) => <label key={u}><input type="radio" name="use_case" value={u} /><span>{u}</span></label>)}
            </fieldset>
          </DemoForm>
        </section>
      </main>
      <Footer mark={<NexovLogo />} columns={[['Products', [['AUVIA', '/auvia'], ['AUVIA Collect', '#demo'], ['Voice agents', '#build-1'], ['AI SaaS and CRM', '#build-2']]], FOLLOW, LEGAL]} />
    </div>
  )
}
