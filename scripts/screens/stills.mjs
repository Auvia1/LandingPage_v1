// Still pictures from the patient story, for the product card and for browsers without 3D. Needs the dev server: node scripts/screens/stills.mjs
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=9334', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'stills-'))}`, '--hide-scrollbars', '--use-angle=metal', 'about:blank'], { stdio: 'ignore' })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
try {
  let page
  for (let i = 0; i < 40 && !page; i++) { await wait(250); page = await fetch('http://localhost:9334/json').then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null) }
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r })
  let n = 0; const open = new Map()
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { open.get(m.id)(m); open.delete(m.id) } }
  const send = (method, params = {}) => new Promise((ok, no) => { open.set(++n, (m) => (m.error ? no(new Error(m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id: n, method, params })) })
  const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value }
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1.4, mobile: false })
  await send('Page.navigate', { url: 'http://localhost:5188/scripts/screens/film.html' })
  for (let i = 0; i < 100 && !(await run('!!document.body?.dataset.ready')); i++) await wait(250)
  const hold = await run(`import('/src/site/story.js').then((m) => m.HOLD)`)
  for (const [i, t] of hold.entries()) {
    await run(`film.render(${t}); new Promise((r) => requestAnimationFrame(() => { film.render(${t}); requestAnimationFrame(r) }))`)
    const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 84 })
    writeFileSync(new URL(`../../public/story/still-${i}.webp`, import.meta.url), Buffer.from(data, 'base64'))
  }
  await send('Page.navigate', { url: 'http://localhost:5188/scripts/screens/work.html' }); await wait(1500)
  for (let i = 0; i < 100 && !(await run('!!window.step')); i++) await wait(250)
  for (let i = 0; i < 5; i++) {
    await run(`step(${i}); new Promise((r) => requestAnimationFrame(() => { step(${i}); requestAnimationFrame(r) }))`)
    const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 84 })
    writeFileSync(new URL(`../../public/story/build-${i}.webp`, import.meta.url), Buffer.from(data, 'base64'))
  }
  await send('Page.navigate', { url: 'http://localhost:5188/scripts/screens/cards.html' }); await wait(1500)
  for (let i = 0; i < 100 && !(await run('!!document.body?.dataset.ready && !!window.card')); i++) await wait(250)
  for (const [name, width, height] of [['collect', 720, 420], ['voice', 720, 420], ['chat', 760, 640]]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false }); await wait(200)
    await run(`card('${name}').then(() => new Promise((r) => setTimeout(r, 500)))`)
    const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 84 })
    writeFileSync(new URL(`../../public/story/card-${name}.webp`, import.meta.url), Buffer.from(data, 'base64'))
  }
  ws.close()
} finally { chrome.kill() }
