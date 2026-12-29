// One patient's stay, told with the things that carry his name. Everything is a function of the story's time, so sound and scroll can both drive it.
// Times in this file are the picture's (see shot.js); render() is given the sound's.
import { Euler, Group, Mesh, Object3D, PlaneGeometry, Quaternion, ShadowMaterial, Vector3 } from 'three'
import { above, area as part, backdrop, clamp, ease, land, mix, place, pose, spare, studio } from './studio.js'
import { journeyShot } from './shot.js'
import { arch, blister, bubble, card, flat, pen, phone, places, screen, sheet, strip, tablet, tube } from './things.js'

export const EDGE = '#dde4da' // the page colour round the film
const SCREEN = { w: 2.31, h: 1.6053 }

// what must fit in the picture at each moment: [width, height]
const FRAME = [[0, [2.3, 2.3]], [22, [2.0, 2.1]], [31, [1.25, 1.72]], [35.4, [1.25, 1.68]], [38.6, [2.7, 2.0]], [46, [2.55, 1.8]], [56, [2.45, 1.7]], [60.4, [2.1, 1.8]], [64, [2.3, 2.0]], [70.8, [2.2, 1.9]], [74, [2.05, 2.0]], [78.5, [2.0, 1.95]], [81, [2.7, 2.0]], [89.8, [2.5, 1.75]], [93, [1.9, 2.15]], [96, [1.95, 1.75]], [99, [1.95, 1.75]], [101.4, [1.9, 2.1]], [104.4, [1.4, 1.75]], [110, [1.9, 2.2]]]

const ARCH = [[0, [0.12, 0.02, -0.55, 0, -0.16, 0, 1]], [26, [0.12, 0.02, -0.55, 0, 0.1, 0, 1]], [32, [0.5, 0.32, -0.8, 0, 0.5, 0.1, 1.05]], [36.5, [1.6, 3.2, -1, 0.4, 0.9, 0.3, 1]], [101, [-1.2, -3.4, -1, 0, 0.5, 0, 1]], [105, [-0.16, 0.02, -0.7, 0, 0.22, 0, 1]], [110, [-0.16, 0.02, -0.7, 0, 0.1, 0, 1]]]
const PHONE = [[0, [-0.28, -0.12, 0.3, -0.12, 0.4, -0.1, 1]], [14, [-0.24, -0.1, 0.3, -0.09, 0.2, -0.085, 1]], [27, [-0.1, -0.06, 0.32, -0.05, -0.05, -0.03, 1]], [31.2, [0, -0.02, 0.4, -0.08, -0.34, 0.045, 1]], [35.2, [0, 0, 0.4, -0.06, -0.2, 0.03, 1]], [38.4, [-2.3, 1.7, -0.6, 0.2, 1.3, 0.4, 0.9]], [101.6, [1.5, -2.7, 0.4, -0.7, -0.7, -0.3, 1]], [103.9, [0.3, 0, 0.35, -0.08, -0.3, 0.035, 1]], [110, [0.36, -0.02, 0.35, -0.06, -0.12, 0.02, 1]]]
const TABLET = [[34.9, [1.6, -2.7, -0.5, -1.2, -0.6, 0.35, 1]], [38.4, [0, 0, 0, -0.26, -0.36, 0.05, 1]], [48, [0.04, 0, 0.05, -0.2, -0.2, 0.025, 1]], [56.6, [0, 0.02, 0.05, -0.14, 0.12, -0.02, 1]], [60.2, [-0.6, 2.9, -0.9, 0.9, 0.3, -0.2, 1]],
  [60.21, [1.4, -3, -0.4, -1.1, 0.5, -0.3, 1]], [78.2, [1.4, -3, -0.4, -1.1, 0.5, -0.3, 1]], [81, [0, 0, 0, -0.22, 0.34, -0.04, 1]], [89.4, [-0.02, 0.02, 0.05, -0.16, 0.16, -0.015, 1]], [92.2, [-2.6, 1.6, -1.2, 0.3, 1.1, 0.4, 0.9]]]
const TUBE = [[57, [2.7, -1.3, 0.2, 0, 0.5, 0.7, 1]], [59.9, [0, 0, 0.3, 0.12, -0.12, 1.24, 1.12]], [62, [-0.04, -0.03, 0.3, 0.12, -0.08, 1.26, 1.12]], [64.4, [-0.34, -0.46, 0.62, 0.12, -0.1, 1.3, 0.92]], [71, [-0.3, -0.44, 0.62, 0.12, 0.02, 1.27, 0.92]], [73.6, [-2.8, -1.6, 0.6, 0, 0.4, 2.2, 0.9]]]
const REPORT = [[61.4, [2.6, -1.4, -0.6, -0.5, -0.9, -0.5, 0.72]], [64.2, [0.2, 0.06, -0.35, -0.2, -0.2, 0.04, 0.68]], [71, [0.18, 0.08, -0.33, -0.16, -0.1, 0.03, 0.68]], [73.4, [2.8, 1.8, -0.8, 0.3, 0.7, -0.5, 0.68]]]
const PACK_A = [[72.4, [-1.4, 2.8, -0.2, 0.6, 0.6, 1.2, 1]], [75, [-0.34, 0.34, -0.7, -0.28, 0.34, 0.3, 0.92]], [78.6, [-0.34, 0.36, -0.7, -0.24, 0.26, 0.27, 0.92]], [80.6, [-2.4, 1.7, -0.4, 0.2, 0.9, 0.9, 0.92]]]
const PACK_B = [[72.8, [1.8, 2.8, -0.3, 0.6, -0.6, -1.2, 1]], [75.6, [0.46, 0.42, -0.85, -0.3, Math.PI - 0.32, 0.26, 0.92]], [78.6, [0.46, 0.44, -0.85, -0.26, Math.PI - 0.24, 0.23, 0.92]], [80.8, [2.4, 1.9, -0.6, 0.2, Math.PI + 0.5, -0.6, 0.92]]]
const CARD = [[84.9, [2.3, -1.3, 1.2, -0.8, -0.9, 0.6, 1]], [86.4, [0.42, -0.2, 0.75, -0.2, 0.24, 0.1, 1]], [87.1, [0.32, -0.14, 0.72, -0.18, 0.3, 0.06, 1]]]
const SHEET = [[90, [1.5, -3.3, 0, -1.1, -0.4, 0.5, 0.7]], [93, [0, 0, 0, -0.24, -0.22, 0.045, 0.7]], [96, [-0.22, 0.66, 0.1, -0.3, -0.16, 0.05, 1]], [98.8, [-0.22, 0.66, 0.1, -0.28, -0.1, 0.04, 1]], [101.2, [0, 0.04, 0, -0.2, 0.1, 0, 0.7]]]
/** The moment that best shows each step, for people who prefer no movement. */
const HOLD = [9, 35, 56.85, 66, 77, 89.95, 98.4, 107.5]

const box = new Object3D()
/** Where a spot on a thing is in the picture: position, turn and size. */
function spot(thing, at, turn = [0, 0, 0], size = 1) {
  thing.updateMatrix(); box.position.set(...at); box.rotation.set(...turn); box.scale.setScalar(size); box.updateMatrix()
  const m = box.matrix.clone().premultiply(thing.matrix), p = new Vector3(), q = new Quaternion(), s = new Vector3(); m.decompose(p, q, s)
  return { p, q, s: s.x }
}
const free = (x, y, z, a, b, c, s = 1) => ({ p: new Vector3(x, y, z), q: new Quaternion().setFromEuler(new Euler(a, b, c)), s })
const between = (a, b, k, arc = 0) => { const p = a.p.clone().lerp(b.p, k); p.z += Math.sin(k * Math.PI) * arc; return { p, q: a.q.clone().slerp(b.q, k), s: mix(a.s, b.s, k) } }
const set = (thing, { p, q, s }) => { thing.position.copy(p); thing.quaternion.copy(q); thing.scale.setScalar(s) }
const onTablet = (id, layer, z = 0.04) => { const l = places[id].layers[layer]; return [((l.x + l.w / 2) / 1180 - 0.5) * SCREEN.w, (0.5 - (l.y + l.h / 2) / 820) * SCREEN.h, z] }

const SF = '-apple-system, "SF Pro Text", system-ui, sans-serif'
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const FACES = { a: { name: 'AUVIA', mark: 'arch', dark: true }, c: { name: 'Kiran', mark: 'K' } }
const HUNG = 27 // the talk is over and the phone comes close
const arrive = (t, at) => { const k = land(t, at, at + 0.55); return { alpha: clamp((t - at) / 0.18), dy: (1 - k) * 26, grow: mix(0.9, 1, k) } }

function paintPhone(b, t, talked) { // talked: seconds since AUVIA picked up
  const { g } = b
  if (t < 31.7) {
    b.base('call')
    g.fillStyle = 'rgb(255 255 255 / .74)'; g.font = `400 20px ${SF}`; g.textAlign = 'center'
    g.fillText(t < 2.6 ? 'calling…' : clock(talked), b.w / 2, 176)
    const k = land(t, 28.7, 29.3) - ease(t, 30.9, 31.2)
    if (k > 0) b.part('call', 'banner', { dy: (k - 1) * 150 })
  }
  if (t >= 31 && t < 100) {
    const k = land(t, 31, 31.7)
    g.save(); g.globalAlpha = 1; g.translate((1 - k) * b.w, 0); b.base('chat')
    g.fillStyle = '#34c759'; g.beginPath(); g.roundRect(39, 16, 64, 26, 13); g.fill() // still on the call
    g.fillStyle = '#fff'; g.font = `600 16px ${SF}`; g.textAlign = 'center'; g.fillText('7:42', 71, 34.8)
    b.part('chat', 'booked', { ...arrive(t, 31.6), from: [0, 1] }); b.part('chat', 'thanks', { ...arrive(t, 34.3), from: [1, 1] }); g.restore()
  }
  if (t >= 100) { b.base('later'); b.part('later', 'reminder', { ...arrive(t, 104.4), from: [0, 1] }) }
}

function paintTablet(b, t, loud) {
  const { g } = b, id = t < 70 ? 'scribe' : 'claim'
  b.base(id)
  if (id === 'scribe') {
    const on = t > 37.8 && t < 58.1
    g.fillStyle = '#d3f04a'
    for (let i = 0; i < 52; i++) { const h = 3 + (on ? loud(t - (51 - i) * 0.09) : 0) * 58; g.globalAlpha = 0.35 + (i / 52) * 0.65; g.beginPath(); g.roundRect(142 + i * 6.95, 226 - h / 2, 3.4, h, 1.7); g.fill() }
    g.globalAlpha = 1
    ;[37.9, 42.6, 47.8, 51.04, 54.8].forEach((at, i) => b.part(id, `say${i + 1}`, { alpha: ease(t, at, at + 0.5), dy: (1 - land(t, at, at + 0.7)) * 14 }))
    ;[45.6, 52.6, 53.5, 55.3, 56.1].forEach((at, i) => b.part(id, `note${i + 1}`, { wipe: ease(t, at, at + 0.9), alpha: clamp((t - at) / 0.2) }))
  } else {
    const found = ease(t, 87.75, 88.1), sent = ease(t, 89.5, 89.8)
    b.part(id, 'missing', { alpha: 1 - found }); b.part(id, 'found', { alpha: found })
    b.part(id, 'wait', { alpha: 1 - found }); b.part(id, 'send', { alpha: 1 - sent, grow: 1 - 0.05 * (ease(t, 89.2, 89.35) - ease(t, 89.35, 89.5)) }); b.part(id, 'sent', { alpha: sent })
  }
}

function paintSummary(b, t) { b.base('summary'); b.part('summary', 'sign', { wipe: clamp((t - 95.6) / 2.2) }) }

/** `story` is the call's entry in calls.json. */
export async function openStory(host, call) {
  const story = journeyShot(call)
  const s = studio(host), { renderer, scene, camera } = s
  try {
    const onPhone = await screen(['call', 'chat', 'later'], renderer, 1) // the opening needs nothing else, so it is drawn first
    let onPad, onPaper, closed = false
    const loud = (t) => (call.env[Math.floor(story.toSound(t) / 0.05)] ?? 0) / 99
    const root = new Group(); scene.add(root)
    const wall = new Mesh(new PlaneGeometry(30, 30), new ShadowMaterial({ color: '#1d3226', opacity: 0.2 })); wall.position.z = -1.25; wall.receiveShadow = true; scene.add(wall)
    const it = { arch: arch('#e3eadf'), phone: phone(onPhone.map), ...Object.fromEntries(['tablet', 'tube', 'report', 'a', 'b', 'card', 'sheet', 'pen', 'strip'].map((n) => [n, new Group()])) } // empty until rest() brings the real ones
    for (const o of Object.values(it)) root.add(o)
    const orb = it.arch.userData.orb
    const signAt = places.summary.layers.sign
    let talk = []

    let W = 1, H = 1, area = [0.7, 0.5, 0.58, 0.92], shape = ''
    const fit = () => {
      W = host.clientWidth || 1; H = host.clientHeight || 1
      renderer.setSize(W, H, false); camera.aspect = W / H
      area = part(W, H)
      const next = area.join()
      if (next !== shape) { shape = next; scene.background?.dispose(); scene.background = backdrop(EDGE, '#f7faf4', [area[0], area[1]]) }
    }
    fit()
    const watch = new ResizeObserver(fit); watch.observe(host)

    const show = (thing, keys, t, from = keys[0][0], to = keys.at(-1)[0]) => { thing.visible = t >= from && t <= to; if (thing.visible) place(thing, pose(t, keys)) }

    // what is said comes out of the phone: AUVIA to one side, Kiran to the other, the newest lowest
    function showTalk(t, point, edge, px) { // px: how much one pixel of the screen is, that near
      const p = it.phone.position, upright = W / H < 1, clear = (0.335 - area[0]) * W * px, floor = upright ? Math.max(p.y - 0.9, (area[1] * H + 215 - H) * px) : p.y - (H < 480 ? 0.72 : 0.34), // beside the words on a wide screen, above them on a tall one
        over = 1 - ease(t, HUNG, HUNG + 1), from = spot(it.phone, [0, 0.1, 0.06], [0, 0, 0], point * 0.25)
      const come = talk.map((x) => land(t, x.from - 0.2, x.from + 0.7)); let up = 0
      for (let i = talk.length - 1; i >= 0; i--) {
        const { card, who, from: at, to } = talk[i], { W: w, H: h, fade, say } = card.userData, left = who === 'a', k = come[i]
        fade(clamp(k * 5) * (1 - (come[i + 2] ?? 0)) * over)
        if (card.visible) {
          say((t - at) / (to - at) + 0.04)
          const x = upright ? (left ? -1 : 1) * (edge - (w / 2) * point) : left ? Math.max(p.x - 0.23 - (w / 2) * point, clear + (w / 2) * point) : Math.min(p.x + 0.25 + (w / 2) * point, (0.985 - area[0]) * W * px - (w / 2) * point)
          set(card, between(from, free(x, floor + up + (h / 2) * point, 0.68, -0.04, left ? 0.1 : -0.1, 0, point), k, 0.25))
        }
        up += k * (h + 12) * point
      }
    }

    let drawn = [0]
    function render(heard, more = {}) {
      drawn = [heard, more]; const t = story.toShot(heard)
      const { sway = 0, look = [0, 0] } = more
      show(it.arch, ARCH, t); if (t > 36.5 && t < 101) it.arch.visible = false
      show(it.phone, PHONE, t); if (t > 38.4 && t < 101.6) it.phone.visible = false
      show(it.tablet, TABLET, t); if (t > 60.2 && t < 78.2) it.tablet.visible = false
      show(it.tube, TUBE, t); show(it.report, REPORT, t); show(it.a, PACK_A, t); show(it.b, PACK_B, t)

      const talking = story.turns.some((x) => x.who === 'a' && t >= x.from && t <= x.to + 0.3), beat = talking ? loud(t) : 0
      orb.material.emissiveIntensity = 0.28 + beat * 0.9; orb.scale.setScalar(1 + beat * 0.07)

      // the member card, into its row on the claim
      it.card.visible = t > 84.9 && t < 87.95
      if (it.card.visible) {
        place(it.card, pose(t, CARD))
        if (t > 87.1) set(it.card, between(free(...CARD.at(-1)[1]), spot(it.tablet, onTablet('claim', 'missing'), [0, 0, 0], 0.16), ease(t, 87.1, 87.9)))
      }

      // his name: from the note, round the tube, round his wrist
      const name = it.strip; name.visible = t > 56.9 && t < 80.4
      if (name.visible) {
        const onTube = spot(it.tube, [0, -0.32, 0.1735], [0, 0, -Math.PI / 2]), wrapped = { long: 0.84, tall: 0.332, across: 1 / 0.1735 }
        if (t < 60.9) {
          const k = ease(t, 57.7, 60.5), wrap = ease(t, 59.9, 60.9), born = land(t, 56.9, 57.6)
          place(it.tablet, pose(Math.min(t, 57.6), TABLET)) // it lets go here, so the label stays when the tablet leaves
          const start = spot(it.tablet, onTablet('scribe', 'note4', 0.05), [0, 0, 0], mix(0.2, 0.62, born))
          place(it.tablet, pose(t, TABLET))
          set(name, between(start, onTube, k, 0.5)); name.userData.shape({ long: 0.84, tall: 0.332, across: wrap / 0.1735 })
        } else if (t < 70.9) { set(name, onTube); name.userData.shape(wrapped) } else {
          const open = ease(t, 70.9, 71.7), long = ease(t, 71.3, 73), curl = ease(t, 72, 74.4)
          const loop = free(0, mix(-0.44, -0.38, ease(t, 74, 78.6)), 0.82, 0.34, mix(0.3, -0.5, ease(t, 73.4, 78)), 0.07)
          const away = ease(t, 78.4, 80.3); loop.p.y -= away * 2.4; loop.p.x += away * 0.5
          set(name, between(onTube, loop, ease(t, 70.9, 73.6), 0.6))
          name.userData.shape({ long: mix(0.84, 3.1, long), tall: mix(0.332, 0.31, long), across: (1 - open) / 0.1735, along: curl / 0.505, turn: ease(t, 71.4, 72.6) })
        }
      }

      // the summary: drafted, signed, sent
      it.sheet.visible = t > 90 && t < 103.8
      if (it.sheet.visible) {
        place(it.sheet, pose(t, SHEET))
        if (t > 101.3) set(it.sheet, between(free(...SHEET.at(-1)[1]), spot(it.phone, [-0.13, 0.44, 0.06], [0, 0, 0], 0.055), ease(t, 101.3, 103.7), 0.3))
        if (t < 101.4) onPaper.paint(`${Math.round(clamp(t - 95.6, 0, 2.2) * 40)}`, (b) => paintSummary(b, t))
      }
      it.pen.visible = t > 94 && t < 100
      if (it.pen.visible) {
        const k = clamp((t - 95.6) / 2.2), px = signAt.x + 6 + (signAt.w - 8) * k, py = signAt.y + signAt.h * 0.6 + Math.sin(k * 46) * 9 - Math.sin(k * 7) * 5
        const x = (px / 794 - 0.5) * 2.1, y = (0.5 - py / 1123) * 2.97, busy = t > 95.6 && t < 97.8
        const writing = spot(it.sheet, [x, y, it.sheet.userData.lift(x, y) + (busy ? 0.004 : 0.03)], [0.62, 0, -0.62 + Math.sin(k * 46) * 0.02], 1)
        const off = free(2.2, 1.5, 1.4, 0.2, 0, -1.2)
        set(it.pen, t < 95.6 ? between(off, writing, ease(t, 94, 95.5), 0.2) : between(writing, off, ease(t, 98, 100), 0.2))
      }

      const talked = heard - story.toSound(2.6)
      if (it.phone.visible) onPhone.paint(t < 28.7 ? `c${Math.floor(talked)}` : t < 36 ? `m${Math.round(t * 40)}` : t < 100 ? 'm' : t < 104.3 ? 'l' : `r${Math.round(Math.min(t, 105.2) * 40)}`, (b) => paintPhone(b, t, talked))
      if (it.tablet.visible) onPad.paint(t < 70 ? `s${Math.round(Math.min(t, 58.3) * 24)}` : `i${Math.round(clamp(t, 87.6, 90) * 30)}`, (b) => paintTablet(b, t, loud))

      const k = W / H < 1 ? 1 - ease(t, 0.5, 4) : 0, [oy, oh] = above(H), my = mix(area[1], oy, k), mh = mix(area[3], oh, k) // the opening has more words under it
      camera.setViewOffset(W, H, (0.5 - area[0]) * W, (0.5 - my) * H, W, H)
      const [fw, fh] = pose(t, FRAME), tan = Math.tan((camera.fov * Math.PI) / 360)
      camera.position.set(0, 0, Math.max(fh / (2 * tan * mh), fw / (2 * tan * camera.aspect * area[2])))
      const near = (camera.position.z - 0.7) * tan; showTalk(t, Math.max(0.0031, ((2 * near) / H) * (H < 480 ? 0.76 : 1)), near * camera.aspect * 0.95, (2 * near) / H) // a point of type stays a point of type on every screen
      root.rotation.set(look[1] * 0.05 + Math.sin(sway * 0.5) * 0.012, look[0] * 0.09 + Math.sin(sway * 0.37) * 0.022, 0)
      renderer.render(scene, camera)
    }
    await renderer.compileAsync(scene, camera); render(0)
    const film = { render, upto: 0, hold: HOLD.map(story.toSound), studio: s, close() { closed = true; watch.disconnect(); s.close() } } // upto: how far into the story it can be drawn so far

    /** Everything after the opening, a piece at a time so the page never stops answering. */
    film.rest = async () => {
      await document.fonts.load('600 15px Urbanist')
      for (const x of story.turns.filter((x) => x.to < HUNG)) { await spare(); if (closed) return; const b = bubble({ ...FACES[x.who], text: x.text }, renderer); root.add(b); b.userData.order(talk.length); talk.push({ ...x, card: b }) }
      film.upto = story.toSound(HUNG)
      let label, band, foil, member, blood
      ;[onPad, onPaper, label, band, foil, member, blood] = await Promise.all([screen(['scribe', 'claim'], renderer), screen(['summary'], renderer), ...['label', 'band', 'foil', 'member', 'report'].map((n) => flat(n, renderer)), onPhone.more()])
      for (const [name, make] of Object.entries({ tablet: () => tablet(onPad.map), tube, report: () => sheet(blood), a: () => blister(foil), b: () => blister(foil), card: () => card(member), sheet: () => sheet(onPaper.map), pen, strip: () => strip(label, band) })) {
        await spare(); if (closed) return
        root.remove(it[name]); it[name] = make(); it[name].visible = false; root.add(it[name])
      }
      await renderer.compileAsync(scene, camera)
      for (const t of [33, 40, 66, 76, 97]) { await spare(); if (closed) return; const now = drawn; render(story.toSound(t)); render(...now) } // each scene once, unseen, so nothing stutters later
      film.upto = Infinity
    }
    return film
  } catch (e) { s.close(); throw e }
}
