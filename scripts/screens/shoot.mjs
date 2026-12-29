// node scripts/screens/shoot.mjs  (with the dev server on 5188). Shoots the story screens into public/story/ and their layer places into src/site/screens.json.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const only = process.argv.slice(2)
const out = new URL('../../public/story/', import.meta.url).pathname
mkdirSync(out, { recursive: true })
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'shoot-'))}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
try {
  let page
  for (let i = 0; i < 40 && !page; i++) { await wait(250); page = await fetch('http://127.0.0.1:9333/json').then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null) }
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((r) => { ws.onopen = r })
  let id = 0; const open = new Map()
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (open.has(m.id)) { const [yes, no] = open.get(m.id); m.error ? no(new Error(m.error.message)) : yes(m.result) } }
  const send = (method, params = {}) => new Promise((yes, no) => { open.set(++id, [yes, no]); ws.send(JSON.stringify({ id, method, params })) })
  const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value }
  await send('Emulation.setDeviceMetricsOverride', { width: 2000, height: 1400, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: 'http://localhost:5188/scripts/screens/index.html' })
  for (let i = 0; i < 60 && !(await run('!!document.body?.dataset.ready')); i++) await wait(250)
  await run(`document.fonts.ready.then(() => { document.body.style.background = 'none'; document.documentElement.style.background = 'none' })`)
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })
  const shots = await run(`[...document.querySelectorAll('.shot')].map((s) => { const b = s.getBoundingClientRect(); return { id: s.id, x: b.x + scrollX, y: b.y + scrollY, w: b.width, h: b.height, layers: [...s.querySelectorAll('[data-layer]')].map((l) => { const c = l.getBoundingClientRect(); return { name: l.dataset.layer, x: c.x - b.x, y: c.y - b.y, w: c.width, h: c.height } }) } })`)
  const DENSITY = { app: 2, desk: 1.5, 'lead-card': 2, layer: 1, ios: 3, a4: 2, label: 1.5, band: 1.4, member: 1.4, foil: 1.4 }
  const places = {}
  for (const s of shots) {
    const kind = await run(`document.getElementById('${s.id}').classList[1]`), scale = DENSITY[kind]
    const shoot = async (name, show, box) => {
      await run(`document.querySelectorAll('style.now').forEach((e) => e.remove()); document.head.insertAdjacentHTML('beforeend', \`<style class="now">${show}</style>\`)`)
      const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 90, captureBeyondViewport: true, clip: { ...box, scale } })
      writeFileSync(join(out, `${name}.webp`), Buffer.from(data, 'base64'))
    }
    const pad = 8 // room for the bubble's tail
    for (const l of s.layers) Object.assign(l, { x: l.x - pad, y: l.y - pad, w: l.w + pad * 2, h: l.h + pad * 2 })
    places[s.id] = { w: s.w, h: s.h, scale, layers: Object.fromEntries(s.layers.map(({ name, ...box }) => [name, box])) }
    if (only.length && !only.includes(s.id)) continue
    await shoot(s.id, '[data-layer]{visibility:hidden!important}', { x: s.x, y: s.y, width: s.w, height: s.h })
    for (const l of s.layers) {
      const box = places[s.id].layers[l.name]
      await shoot(`${s.id}-${l.name}`, `#${s.id},#${s.id} *{visibility:hidden} #${s.id} [data-layer=${l.name}],#${s.id} [data-layer=${l.name}] *{visibility:visible}`, { x: s.x + box.x, y: s.y + box.y, width: box.w, height: box.h })
    }
  }
  writeFileSync(new URL('../../src/site/screens.json', import.meta.url), JSON.stringify(places))
  ws.close()
} finally { chrome.kill() }
