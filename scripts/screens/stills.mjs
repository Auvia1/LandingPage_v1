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
  const size = (width, height, deviceScaleFactor) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false })
  const save = (name, data) => writeFileSync(new URL(`../../public/story/${name}.webp`, import.meta.url), Buffer.from(data, 'base64'))
  // The opening without its backdrop: drawn on black and on white, the difference is how solid each point is. Cut as in src/site/Still.jsx.
  const cut = (draw, frame, [w, h], wide) => run(`(async () => {
    const { opening } = await import('/src/site/ease.js'), { scene } = film.studio, src = document.querySelector('#h canvas'), was = scene.background, { Color } = await import('/node_modules/.vite/deps/three.js')
    const { x, y, unit } = opening(innerWidth, innerHeight, ${JSON.stringify(frame)}), d = src.width / innerWidth, W = Math.round(${w} * unit * d), H = Math.round(${h} * unit * d), shots = []
    for (const back of ['#000', '#fff']) { scene.background = new Color(back); ${draw}; const c = new OffscreenCanvas(W, H), g = c.getContext('2d'); g.fillStyle = back; g.fillRect(0, 0, W, H); g.drawImage(src, W / 2 - x * d, H / 2 - y * d); shots.push(g.getImageData(0, 0, W, H)) }
    scene.background = was
    const [b, wh] = shots.map((s) => s.data), out = new ImageData(W, H), edge = 0.07 * W, right = Math.min(W, W / 2 + (innerWidth - x) * d) // the screen may end before the cut does
    for (let i = 0; i < b.length; i += 4) {
      const px = (i / 4) % W, py = Math.floor(i / 4 / W), a = Math.max(0, Math.min(1, px >= right ? 0 : 1 - (wh[i] + wh[i + 1] + wh[i + 2] - b[i] - b[i + 1] - b[i + 2]) / 765)), soft = Math.min(1, px / edge, (right - px) / edge, py / edge, (H - py) / edge)
      for (let n = 0; n < 3; n++) out.data[i + n] = a ? Math.min(255, b[i + n] / a) : 0
      out.data[i + 3] = a * 255 * (a > 0.9 ? 1 : soft)
    }
    const c = new OffscreenCanvas(W, H); c.getContext('2d').putImageData(out, 0, 0)
    const s = new OffscreenCanvas(${wide}, Math.round(${wide} * H / W)), g = s.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, s.width, s.height)
    const bytes = new Uint8Array(await (await s.convertToBlob({ type: 'image/webp', quality: 0.82 })).arrayBuffer()); let t = ''; for (const v of bytes) t += String.fromCharCode(v); return btoa(t)
  })()`)
  for (const [kind, w, h, d, ...rest] of [['up', 1390, 1400, 1, [3.5, 3.2], 1100], ['wide', 1440, 900, 2, [4.4, 3.4], 1700]]) {
    for (const [name, page, ready, draw, frame] of [['auvia', 'film', '!!document.body?.dataset.ready', 'film.render(0)', { up: [2.3, 2.3], wide: [2.3, 2.3] }], ['nexov', 'work', '!!window.step', 'at(0, 12.4)', { up: [3.16, 2.9], wide: [3.5, 2.75] }]]) {
      await size(w, h, d); await send('Page.navigate', { url: `http://localhost:5188/scripts/screens/${page}.html` }); await wait(1200)
      for (let i = 0; i < 100 && !(await run(ready)); i++) await wait(250)
      save(`open-${name}-${kind}`, await cut(draw, frame[kind], ...rest))
      const tag = kind === 'up' ? '-up' : ''
      await size(...(tag ? [430, 932, 2] : [1440, 900, 1.4])); await wait(300)
      const each = page === 'film' ? (await run(`import('/src/site/story.js').then((m) => m.HOLD)`)).map((t, i) => [`still-${i}`, `film.render(${t})`]) : [0, 1, 2, 3, 4].map((i) => [`build-${i}`, i ? `step(${i})` : 'at(0, 12.4)'])
      for (const [file, show] of each) {
        await run(`${show}; new Promise((r) => requestAnimationFrame(() => { ${show}; requestAnimationFrame(r) }))`)
        save(file + tag, (await send('Page.captureScreenshot', { format: 'webp', quality: tag ? 78 : 84 })).data)
        if (!tag && /build-[1-4]|still-[027]/.test(file)) save(`menu-${file}`, (await send('Page.captureScreenshot', { format: 'webp', quality: 80, clip: { x: 540, y: 160, width: 900, height: 549, scale: 0.7 } })).data) // for the menu
      }
    }
  }
  await send('Page.navigate', { url: 'http://localhost:5188/scripts/screens/cards.html' }); await wait(1500)
  for (let i = 0; i < 100 && !(await run('!!document.body?.dataset.ready && !!window.card')); i++) await wait(250)
  for (const [name, width, height] of [['collect', 720, 420], ['voice', 720, 420], ['chat', 760, 640]]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false }); await wait(200)
    await run(`card('${name}').then(() => new Promise((r) => setTimeout(r, 500)))`)
    const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 84 })
    save(`card-${name}`, data)
  }
  ws.close()
} finally { chrome.kill() }
