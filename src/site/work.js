// What NexovAI builds, told with one customer: a call about a home, the lead it becomes, the app drawn for them, and what that app stands on.
import { BufferGeometry, Euler, Group, LineDashedMaterial, LineSegments, Mesh, Object3D, PlaneGeometry, Quaternion, ShadowMaterial, Vector3 } from 'three'
import { above, area as part, backdrop, clamp, ease, land, mix, place, pose, spare, studio } from './studio.js'
import { BOARD, board, bubble, display, flat, pen, phone, places, screen, sheet, tile } from './things.js'
import { homeShot } from './shot.js'
import { voice } from './fibres.js'

// Time runs 0 to 5, one for each step. A step is settled from its own number to about .5 after it.
export const OPEN = { up: [3.16, 2.9], wide: [3.5, 2.75] } // what the opening must fit
const FRAME = [[0.5, OPEN.wide], [0.95, [2.7, 2.75]], [1.5, [2.7, 2.75]], [1.95, [3.95, 2.5]], [2.5, [3.95, 2.5]], [2.95, [2.5, 2.3]], [3.5, [2.5, 2.3]], [4, [2.9, 3.35]]]
const UPRIGHT = [[0.5, OPEN.up], [0.95, [2.7, 2.75]], [1.5, [2.7, 2.75]], [1.95, [3.25, 2.6]], [2.5, [3.25, 2.6]], [2.95, [2.5, 2.3]], [3.5, [2.5, 2.3]], [4, [2.75, 2.9]]]
const TABLE = { // the board. Nothing passes through the words: they are on the left on wide screens, at the bottom on upright ones
  wide: [[1.5, [1.5, -4.4, -1, -1.3, 0, 0.8, 1]], [1.92, [0.12, 0, 0, -0.78, 0, 0.4, 1]], [2.5, [0.06, 0.04, 0, -0.68, 0, 0.32, 1]], [2.88, [1.5, 4.2, -2, -0.2, -0.3, 0.1, 1]]],
  up: [[1.5, [1.5, 4.4, -1, -1.3, 0, 0.8, 1]], [1.92, [0.1, 0, 0, -0.72, 0, 0.34, 1]], [2.5, [-0.1, 0, 0, -0.62, 0, 0.26, 1]], [2.88, [-3.6, 1.6, -2, -0.2, 0.3, 0.1, 1]]],
}
// Who is on it: picture, colour, column, row, and how high the card floats. Rohan's comes last, from the call.
const CARDS = [['divya', '#1a4427', 0, 0, 0.06], ['imran', '#fdfefc', 0, 1, 0.05], ['arjun', '#fdfefc', 0, 2, 0.07], ['lakshmi', '#a9cbb8', 1, 1, 0.06], ['farah', '#1a4427', 2, 0, 0.05], ['dev', '#ecd0ca', 2, 1, 0.1], ['rohan', '#d3f04a', 1, 0, 0.1]]
const CARD = [(372 / 1440) * BOARD[0], (188 / 1440) * BOARD[0]]
const seat = (column, row) => [((336 + column * 420) / 1440 - 0.5) * BOARD[0], (0.5 - (334 + row * 202) / 900) * BOARD[1]]

// The opening runs by its own clock, in seconds: the call, what it puts in the week, what the month comes to, and round again. While the sound plays, the call is the clock. Times here are the picture's (see shot.js).
const ROUND = 34, START = 12.4 // it begins at its best moment, which is also the still picture's
const TOLD = [3.2, 6.4, 10.3, 15.6], SENT = 18.3, FLY = 1.15 // when the call says each thing, and how long it takes to reach the screen
const TO_WEEK = [20.4, 21.7], TO_MONTH = [25.8, 27.1], BACK = [32.6, 33.9]
const DISPLAY = [[0, [0.22, 0.3, -0.1, 0.04, -0.2, 0, 1]], [12, [0.22, 0.3, -0.1, 0.055, -0.36, 0, 1]], [19.5, [0.22, 0.3, -0.1, 0.045, -0.24, 0, 1]], [24.5, [0.2, 0.3, -0.05, 0.03, 0, 0, 1.02]], [30.5, [0.18, 0.3, -0.05, 0.05, 0.24, 0, 1.02]], [ROUND, [0.22, 0.3, -0.1, 0.04, -0.2, 0, 1]]]
const HAND = { wide: [-1.24, -0.5, 0.95, -0.05, 0.26, 0.06, 0.92], up: [-0.98, -0.72, 0.8, -0.05, 0.2, 0.06, 0.94] }
const GONE = { display: [0.7, 3.7, -1.4, 0.7, -0.7, 0.1, 1], wide: [-0.6, -3.2, 1.2, -0.6, 0.9, -0.4, 0.9], up: [-3, 0.4, 1.2, -0.2, 1.2, -0.3, 1] }
const PAPER = [[2.5, [1.4, 3.3, -0.4, 0.7, -0.5, -0.4, 0.74]], [2.82, [0, 0, 0, -0.14, 0.1, 0.03, 0.74]], [2.98, [0, 0, 0, -0.12, 0.08, 0.03, 0.74]], [3.2, [-0.5, 0.03, -0.35, -0.12, 0.26, 0.05, 0.74]], [3.52, [-0.5, 0.03, -0.35, -0.12, 0.2, 0.05, 0.74]], [3.8, [-0.3, 3.4, -0.9, 0.6, 0.4, 0.2, 0.74]]]
const APP = [[3.2, [0.6, -0.05, 0.5, -0.06, -0.3, 0.02, 1.12]], [3.52, [0.6, -0.05, 0.5, -0.06, -0.22, 0.02, 1.12]]]
const COUNT = 5
const LAYERS = [['servers', '#12301a'], ['records', '#4f8a4a'], ['security', '#cfe3c4'], ['payments', '#fbfcfa']], LAYER = [2.06, 1.545], LYING = [-0.98, 0, 0.62] // what the app stands on, from the ground up
export const REST = 0.25 // how far into a step it is best seen

/** Dashed lines through the four corners, as on a drawing. One unit tall for each layer. */
function corners() {
  const [x, y] = LAYER.map((v) => v / 2 - 0.09), g = new BufferGeometry().setFromPoints([[x, y], [-x, y], [x, -y], [-x, -y]].flatMap(([a, b]) => [new Vector3(a, b, -1.9), new Vector3(a, b, 1.1)]))
  const lines = new LineSegments(g, new LineDashedMaterial({ color: '#1b3d22', dashSize: 0.09, gapSize: 0.07, transparent: true })); lines.computeLineDistances(); return lines
}
/** Late light through a window, on the paper behind everything. */
function daylight({ image }) {
  const c = document.createElement('canvas'), n = image.width; c.width = c.height = n
  const g = c.getContext('2d'), across = g.createLinearGradient(0.1 * n, 0, 1.02 * n, 0.62 * n)
  for (const [at, on] of [[0.2, 0], [0.27, 1], [0.37, 1], [0.43, 0], [0.47, 0], [0.53, 1], [0.6, 1], [0.67, 0], [0.71, 0], [0.76, 1], [0.8, 1], [0.86, 0]]) across.addColorStop(at, `rgb(150 176 156 / ${on * 0.34})`)
  g.fillStyle = across; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'destination-in'
  const pool = g.createRadialGradient(0.68 * n, 0.4 * n, 0, 0.68 * n, 0.4 * n, 0.52 * n); pool.addColorStop(0, '#000'); pool.addColorStop(0.45, '#000c'); pool.addColorStop(1, '#0000'); g.fillStyle = pool; g.fillRect(0, 0, n, n)
  image.getContext('2d').drawImage(c, 0, 0)
}

const box = new Object3D()
const free = ([x, y, z, a, b, c, s]) => ({ p: new Vector3(x, y, z), q: new Quaternion().setFromEuler(new Euler(a, b, c)), s })
function spot(thing, at, size) { thing.updateMatrix(); box.position.set(...at); box.rotation.set(0, 0, 0); box.scale.setScalar(size); box.updateMatrix(); const p = new Vector3(), q = new Quaternion(), s = new Vector3(); box.matrix.clone().premultiply(thing.matrix).decompose(p, q, s); return { p, q, s: s.x } }
const SF = '-apple-system, "SF Pro Text", system-ui, sans-serif'
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** `ear(i)` gives the loudness heard i steps ago; `call` is the entry in calls.json. */
export async function openWork(host, ear, sound, edge) {
  const call = homeShot(sound)
  const s = studio(host), { renderer, scene, camera } = s
  try {
    await document.fonts.load('600 20px Urbanist')
    const [onDisplay, onPhone] = await Promise.all([screen(['desk', 'week', 'month'], renderer, 1), screen(['homecall', 'homelock', 'homes', 'sketch'], renderer, 1)]) // the opening needs no more, so it is drawn first
    let onBoard, onPaper, closed = false
    if (innerWidth >= innerHeight) { s.key.shadow.mapSize.setScalar(768); Object.assign(s.key.shadow.camera, { left: -4.8, right: 4.8, top: 4.8, bottom: -4.8 }) } // wide enough for what slides away
    s.key.shadow.normalBias = 0.05 // the board leans away from the light, and would shade itself in stripes
    const root = new Group(); scene.add(root)
    const wall = new Mesh(new PlaneGeometry(30, 30), new ShadowMaterial({ color: '#1d3226', opacity: 0.2 })); wall.position.z = -1.5; wall.receiveShadow = true; scene.add(wall)
    const it = { display: display(onDisplay.map), phone: phone(onPhone.map), ...Object.fromEntries(['board', 'paper', 'pen', 'voice', 'stack'].map((n) => [n, new Group()])) }, cards = CARDS.map(() => new Group()), layers = LAYERS.map(() => new Group()) // empty until rest() brings the real ones
    root.add(...Object.values(it))
    const facts = ['3 bedroom home', 'Under ₹1 crore', 'Sixth floor', 'Saturday, 11 AM'].map((text) => bubble({ text }, renderer)); root.add(...facts)
    const loud = (at) => (at < 0 || at > call.secs ? 0 : (sound.env[Math.floor(call.toSound(at) / 0.05)] ?? 0) / 99)

    function words(g, text, x, y, wide, tall, lit) { // wraps, and lights the words up as they are said
      let dx = 0, dy = 0, seen = 0
      for (const w of text.split(' ')) { const m = g.measureText(w).width; if (dx && dx + m > wide) { dx = 0; dy += tall } g.globalAlpha = seen <= lit * text.length ? 1 : 0.32; g.fillText(w, x + dx, y + dy); dx += m + tall * 0.2; seen += w.length + 1 }
      g.globalAlpha = 1
    }
    function paintCall(b, c) {
      const { g } = b, at = Math.min(c, call.secs), turn = call.turns.findLast((x) => at >= x.from - 0.1)
      b.base('desk')
      g.fillStyle = '#d3f04a'; g.font = '600 30px Urbanist, sans-serif'; g.textAlign = 'right'; g.fillText(clock(call.toSound(at)), 744, 196); g.textAlign = 'left'
      for (let i = 0; i < 48; i++) { const h = 7 + loud(at - (47 - i) * 0.075) ** 1.25 * 190; g.globalAlpha = 0.25 + (i / 47) * 0.75; g.beginPath(); g.roundRect(182 + i * 11.9, 388 - h / 2, 6, h, 3); g.fill() }
      g.globalAlpha = 1
      if (turn) { g.fillStyle = '#a9c69a'; g.font = '500 23px Urbanist, sans-serif'; g.fillText(turn.who === 'a' ? 'Agent' : 'Rohan', 182, 582); g.fillStyle = '#fff'; g.font = '500 38px Urbanist, sans-serif'; words(g, turn.text, 182, 638, 560, 50, (at - turn.from) / (turn.to - turn.from) + 0.03) }
      TOLD.forEach((h, i) => b.part('desk', `told${i + 1}`, { wipe: ease(c, h + FLY - 0.12, h + FLY + 0.35), alpha: 1 }))
      b.part('desk', 'hot', { alpha: ease(c, 16.9, 17.3), grow: mix(0.8, 1, land(c, 16.9, 17.5)) }); b.part('desk', 'sent', { alpha: ease(c, SENT, SENT + 0.4), dy: 16 * (1 - land(c, SENT, SENT + 0.6)) })
    }
    const PATH = [0.1, 0.16, 0.13, 0.27, 0.31, 0.28, 0.42, 0.47, 0.44, 0.6, 0.66, 0.78], NUMBERS = [[144, 1284], [566, 212], [988, 18]]
    function paintMonth(b, c) {
      const { g } = b, k = ease(c, 26.7, 30), n = land(c, 26.6, 29.4), X = (i) => 144 + i * 76, Y = (v) => 828 - v * 432
      b.base('month'); g.fillStyle = '#fff'; g.font = '600 92px Urbanist, sans-serif'; for (const [x, v] of NUMBERS) g.fillText(Math.round(v * n).toLocaleString('en-IN'), x - 4, 246)
      if (k <= 0) return
      g.save(); g.beginPath(); g.rect(130, 380, 14 + 11 * 76 * k, 460); g.clip(); g.beginPath(); g.moveTo(X(0), Y(PATH[0])); PATH.slice(1).forEach((v, i) => g.bezierCurveTo(X(i + 0.5), Y(PATH[i]), X(i + 0.5), Y(v), X(i + 1), Y(v)))
      g.strokeStyle = '#d3f04a'; g.lineWidth = 7; g.lineCap = 'round'; g.stroke(); g.lineTo(X(11), 828); g.lineTo(X(0), 828); const f = g.createLinearGradient(0, 480, 0, 828); f.addColorStop(0, '#d3f04a3d'); f.addColorStop(1, '#d3f04a00'); g.fillStyle = f; g.fill(); g.restore()
      const e = 11 * k, i = Math.min(10, Math.floor(e)), q = e - i, u = q * q * (3 - 2 * q); g.fillStyle = '#d3f04a'; g.beginPath(); g.arc(X(e), Y(mix(PATH[i], PATH[i + 1], u)), 13, 0, 7); g.fill()
    }
    function paintDisplay(b, c, from, back) { // three pages on one long sheet, and the menu stays where it is
      const now_ = from > TO_WEEK[0] && from < BACK[1] ? from : c, going = now_ !== c // called back to the call from another page
      const { g } = b, down = ease(now_, ...TO_WEEK) + ease(now_, ...TO_MONTH), up = going ? back : ease(c, ...BACK), page = (n, draw) => { const y = (n - down) * b.h; if (Math.abs(y) < b.h) { g.save(); g.translate(0, y); draw(); g.restore() } }
      const week = () => { b.base('week'); b.part('week', 'new', { alpha: ease(now_, 22.1, 22.35), grow: mix(1.35, 1, land(now_, 22.1, 22.8)) }) }
      if (up > 0) { g.save(); g.translate(0, up * b.h); down > 1 ? paintMonth(b, now_) : week(); g.restore(); g.save(); g.translate(0, (up - 1) * b.h); paintCall(b, going ? c : 0); g.restore() } else {
        page(0, () => paintCall(b, c)); page(1, week); page(2, () => paintMonth(b, c))
      }
      g.save(); g.beginPath(); g.rect(0, 0, 104, b.h); g.clip(); b.base('desk'); g.restore()
      const now = up > 0 ? mix(down, 0, up) : down; g.globalCompositeOperation = 'difference'; g.globalAlpha = 0.16; g.fillStyle = '#d3f04a'; g.beginPath(); g.roundRect(22, 121 + now * 78, 60, 60, 20); g.fill(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1
    }
    function paintPhone(b, t, c, from, back) {
      const { g } = b
      if (t < 2) {
        b.base('homecall'); g.fillStyle = 'rgb(255 255 255 / .74)'; g.font = `400 20px ${SF}`; g.textAlign = 'center'; g.fillText(clock(call.toSound(Math.min(c, call.secs))), b.w / 2, 176); g.textAlign = 'left'
        const lock = from && c < 19 ? [from, 1 - back] : [c, 1], over = ease(lock[0], 19.6, 20.1) * (1 - ease(lock[0], 33.2, 33.8)) * lock[1]; if (over > 0) { b.base('homelock', over); const k = land(lock[0], 20.3, 21); b.part('homelock', 'banner', { alpha: clamp((lock[0] - 20.3) / 0.2) * over, dy: (1 - k) * -40, grow: mix(0.92, 1, k) }) }
        return
      }
      const k = ease(t, 3.06, 3.2) // the drawing turns into the app, from the top down
      g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, b.w, b.h)
      g.save(); g.scale(393 / 330, 393 / 330); g.translate(-232, -262); b.part('sketch', 'd3'); b.part('sketch', 'd4'); g.restore(); g.globalAlpha = 1
      if (k > 0) { g.save(); g.beginPath(); g.rect(0, 0, b.w, b.h * k); g.clip(); b.base('homes'); b.part('homes', 'booked', { alpha: ease(t, 3.36, 3.42) }); g.restore() }
    }
    const DRAW = [['d1', 2.72, 2.79], ['d2', 2.78, 2.85], ['d3', 2.84, 2.9], ['d4', 2.89, 2.95], ['d5', 2.94, 3]]
    const paintPaper = (b, t) => { b.base('sketch'); for (const [n, a, z] of DRAW) b.part('sketch', n, { wipe: clamp((t - a) / (z - a)) }) }

    let W, H, area
    const fit = () => {
      W = host.clientWidth || 1; H = host.clientHeight || 1; renderer.setSize(W, H, false); camera.aspect = W / H
      area = part(W, H)
      scene.background?.dispose(); scene.background = backdrop(edge, '#f7faf4', [area[0], area[1]]); if (W > H) daylight(scene.background)
    }
    fit(); const watch = new ResizeObserver(fit); watch.observe(host)
    const show = (thing, keys, t, from = keys[0][0], to = keys.at(-1)[0]) => { thing.visible = t >= from && t <= to; if (thing.visible) place(thing, pose(t, keys)) }

    let drawn = [0, 0], c = START, before, turn = null // turn: from which moment, and when, the opening went back to the call
    function render(t, seconds, look = [0, 0], heard) { // heard: the call's own time while it plays
      drawn = [t, seconds, look, heard]
      const upright = W / H < 1, leave = ease(t, 0.45, 0.85)
      const was = c
      c = heard != null ? call.toShot(heard) : (c + clamp(seconds - (before ?? seconds), 0, 0.1)) % ROUND; before = seconds
      if (heard != null && Math.abs(c - was) > 1) turn = { from: was, at: seconds }
      const back = turn ? ease(seconds, turn.at, turn.at + 0.8) : 1; if (back >= 1) turn = null
      if (c > call.secs && c > film.upto * 100) c = START // the other pages are still loading

      it.display.visible = t < 0.85
      if (it.display.visible) { const a = pose(c, DISPLAY), b = turn && pose(turn.from, DISPLAY); if (b) a.forEach((v, n) => { a[n] = mix(b[n], v, back) }); place(it.display, a.map((v, n) => mix(v + (upright ? [-0.1, 0.14][n] ?? 0 : 0), GONE.display[n], leave))); onDisplay.paint(turn ? `t${seconds}` : c < TO_WEEK[0] ? `a${Math.floor(Math.min(c, 19.6) * 30)}` : `b${Math.floor((c > 22.9 && c < TO_MONTH[0] ? 23 : c > 30.2 && c < BACK[0] ? 31 : c) * 40)}`, (b) => paintDisplay(b, c, turn?.from, back)) }

      show(it.board, TABLE[upright ? 'up' : 'wide'], t)
      if (it.board.visible) cards.forEach((c, i) => {
        const [, , column, row, high] = CARDS[i], [x, y] = seat(column, row), from = i === CARDS.length - 1 ? 1.98 : 1.76 + i * 0.03, k = land(t, from, from + 0.2), up = 1 - k
        c.visible = t > from
        place(c, [x - up * 0.3, y + up * 1.5, 0.06 + high + up * 1.7 + Math.sin(seconds * 0.8 + i * 1.7) * 0.012, up * 0.5, up * -0.3, up * 0.25 + (i % 2 ? 0.012 : -0.014), 1])
      })

      const ring = it.voice, grow = ease(t, 0.5, 0.98) * (1 - ease(t, 1.5, 1.92)); ring.visible = grow > 0.001
      if (ring.visible && ring.userData.hear) {
        ring.userData.hear(ear, seconds, grow)
        ring.rotation.set(-0.16 + look[1] * 0.08, 0.5 + look[0] * 0.16 + Math.sin(seconds * 0.23) * 0.16 + (t < 1 ? 1 - ease(t, 0.5, 1) : -ease(t, 1.5, 2)) * 1.2, 0); ring.scale.setScalar(mix(0.6, 1, grow))
      }

      show(it.paper, PAPER, t); if (it.paper.visible) onPaper?.paint(`${Math.round(clamp(t, 2.7, 3) * 500)}`, (b) => paintPaper(b, t))
      it.pen.visible = t > 2.62 && t < 3.12
      if (it.pen.visible) {
        const now = DRAW.find(([, , z]) => t < z) ?? DRAW.at(-1), k = clamp((t - now[1]) / (now[2] - now[1])), l = places.sketch.layers[now[0]], w = Math.sin(k * 38)
        const x = ((l.x + l.w * k) / 794 - 0.5) * 2.1, y = (0.5 - (l.y + l.h * (0.5 + w * 0.3)) / 1123) * 2.97, tip = spot(it.paper, [x, y, it.paper.userData.lift(x, y) + 0.006], 1.3), away = t < 2.9 ? 1 - ease(t, 2.62, 2.73) : ease(t, 2.99, 3.12)
        place(it.pen, [mix(tip.p.x, 2.6, away), mix(tip.p.y, 1.6, away), mix(tip.p.z, 1.6, away), 0.6, 0, -0.62 + w * 0.02, tip.s])
      }

      // what the app stands on: laid flat, then drawn apart so every layer can be read
      const stand = it.stack; stand.visible = t > 3.5
      if (stand.visible) {
        const come = land(t, 3.5, 3.9), apart = ease(t, 3.72, 4.02) * (0.4 + Math.sin(seconds * 0.6) * 0.008)
        place(stand, [0, mix(-3.4, upright ? -0.12 : 0.02, come), 0, ...LYING, 1]); layers.forEach((l, i) => { l.position.z = 0.07 + (i - 1.9) * (0.075 + apart) })
        if (it.lines) { it.lines.material.opacity = ease(t, 3.95, 4.1) * 0.5; it.lines.scale.z = 0.075 + apart }
      }

      // the phone: on the call, then off the paper as the finished app, then down on its layers
      it.phone.visible = t < 0.85 || t > 2.985
      const side = upright ? 'up' : 'wide'
      if (t < 0.85) place(it.phone, HAND[side].map((v, n) => mix(v, GONE[side][n], leave)))
      else {
        const glide = (from, to, k) => { it.phone.position.lerpVectors(from.p, to.p, k); it.phone.quaternion.slerpQuaternions(from.q, to.q, k); it.phone.scale.setScalar(mix(from.s, to.s, k)) }
        if (t < 3.2) glide(spot(it.paper, [0, -0.155, mix(-0.1, 0.3, ease(t, 2.985, 3.05))], 1.303), free(APP[0][1]), ease(t, 3.03, 3.2))
        else if (t < 3.52) place(it.phone, pose(t, APP))
        else glide(free(APP[1][1]), spot(stand, [0, 0.09, layers[3].position.z + 0.17], 0.86), ease(t, 3.52, 3.95))
      }
      if (it.phone.visible) onPhone.paint(t < 2 ? turn ? `t${seconds}` : `c${c < 19.6 ? Math.floor(c) : c > 21.1 && c < 33.2 ? 'l' : Math.round(c * 30)}` : `h${Math.round(clamp(t, 3, 3.45) * 400)}`, (b) => paintPhone(b, t, c, turn?.from, back))

      const k0 = upright ? 1 - ease(t, 0.5, 1) : 0, [oy, oh] = above(H), my = mix(area[1], oy, k0), mh = mix(area[3], oh, k0) // the opening has more words under it
      camera.setViewOffset(W, H, (0.5 - area[0]) * W, (0.5 - my) * H, W, H)
      const [fw, fh] = pose(t, upright ? UPRIGHT : FRAME), tan = Math.tan((camera.fov * Math.PI) / 360), calm = 1 - ring.visible * grow
      camera.position.z = Math.max(fh / (2 * tan * mh), fw / (2 * tan * camera.aspect * area[2]))
      root.rotation.set((look[1] * 0.05 + Math.sin(seconds * 0.5) * 0.012) * calm, (look[0] * 0.09 + Math.sin(seconds * 0.37) * 0.022) * calm, 0)

      // what the caller says lifts off the phone and lands in its line on the display
      const point = Math.max(0.0031, (1.02 * (camera.position.z - 1.3) * 2 * tan) / H)
      facts.forEach((f, i) => {
        const at = c - TOLD[i], k = clamp(at / FLY); f.userData.fade(t < 0.5 ? clamp(at * 8) * clamp((FLY - at) * 9) * (1 - leave) : 0); if (!f.visible) return
        const l = places.desk.layers[`told${i + 1}`], from = spot(it.phone, [0, 0.12, 0.1], point * 0.3), to = spot(it.display, [((l.x + 8 + f.userData.W * 0.95) / 1440 - 0.5) * 2.87, (0.5 - (l.y + l.h / 2) / 900) * 1.79375, 0.06], 0.0036)
        const out = { p: from.p.clone().add(new Vector3(0.16, 0.42, 0.25)), q: from.q, s: point }, a = land(k, 0, 0.42), b = ease(k, 0.36, 1)
        f.position.copy(from.p).lerp(out.p, a).lerp(to.p, b); f.position.z += Math.sin(b * Math.PI) * 0.3; f.quaternion.copy(from.q).slerp(to.q, b); f.scale.setScalar(mix(mix(from.s, out.s, a), to.s, b))
      })
      renderer.render(scene, camera)
    }
    const film = { render, upto: 0, start: call.toSound(START), studio: s, close() { closed = true; watch.disconnect(); it.voice.customDepthMaterial?.dispose(); s.close() } } // upto: the last step that can be drawn so far
    await renderer.compileAsync(scene, camera); render(0, 0)

    /** Everything after the opening, a piece at a time so the page never stops answering. */
    film.rest = async () => {
      let faces, prints
      ;[onBoard, onPaper, faces, prints] = await Promise.all([screen(['board'], renderer), screen(['sketch'], renderer), Promise.all(CARDS.map(([n]) => flat(`lead-${n}`, renderer))), Promise.all(LAYERS.map(([n]) => flat(n, renderer))), onDisplay.more(), onPhone.more()])
      const swap = async (list, key, make, home = root) => { await spare(); if (closed) return; home.remove(list[key]); list[key] = make(); home.add(list[key]) }
      for (const [name, make] of Object.entries({ voice: () => voice(s.small), board: () => { onBoard.paint('all', (b) => b.base('board')); return board(onBoard.map) }, paper: () => sheet(onPaper.map), pen })) { await swap(it, name, make); if (it[name]) it[name].visible = false }
      for (const [i, [, colour]] of CARDS.entries()) await swap(cards, i, () => tile(faces[i], colour, CARD, 0.055, 0.022), it.board)
      for (const [i, [, colour]] of LAYERS.entries()) await swap(layers, i, () => tile(prints[i], colour, LAYER, 0.13, 0.06), it.stack)
      it.lines = corners(); it.stack.add(it.lines)
      if (closed) return
      await renderer.compileAsync(scene, camera)
      for (const t of [1.25, 2.25, 2.95, 3.25, 4.25]) { await spare(); if (closed) return; const now = drawn, was = c; render(t, now[1]); c = was; render(...now) } // each scene once, unseen, so nothing stutters later
      film.upto = COUNT
    }
    return film
  } catch (e) { s.close(); throw e }
}
