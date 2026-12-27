// What NexovAI builds, told with one customer: a call about a home, the lead it becomes, the app drawn for them, and what that app stands on.
import { Euler, Group, Mesh, Object3D, PlaneGeometry, Quaternion, ShadowMaterial, Vector3 } from 'three'
import { above, backdrop, clamp, ease, land, mix, place, pose, studio } from './studio.js'
import { flat, laptop, pen, phone, places, plate, screen, sheet } from './things.js'
import { voice } from './fibres.js'

// Time runs 0 to 5, one for each step. A step is settled from its own number to about .5 after it.
const FRAME = [[0.5, [3.3, 2.5]], [0.95, [2.7, 2.75]], [1.5, [2.7, 2.75]], [1.95, [3.25, 2.4]], [2.5, [3.25, 2.4]], [2.95, [2.5, 2.3]], [3.5, [2.5, 2.3]], [4, [2.95, 2.4]]]
const UPRIGHT = [[0.5, [3.45, 2.95]], [0.95, [2.7, 2.75]], [1.5, [2.7, 2.75]], [1.95, [1.9, 2.5]], [2.5, [1.9, 2.5]], [2.95, [2.5, 2.3]], [3.5, [2.5, 2.3]], [4, [2.95, 2.5]]]
const LAPTOP = [[0.45, [-0.2, 0.2, -0.3, 0.17, 0.2, 0, 1]], [0.85, [-0.6, 3.4, -1.4, 0.9, 0.7, 0.1, 1]], [1.55, [1.2, -3.6, -0.6, -0.5, -0.7, 0.2, 1]], [1.95, [0, 0.22, 0, 0.15, -0.17, 0, 1]], [2.5, [0, 0.22, 0, 0.14, -0.1, 0, 1]], [2.85, [0.7, -3.5, -1, -0.5, 0.5, -0.2, 1]]]
const NEAR = [[1.55, [0.4, 3.8, -1, 0.6, -0.5, 0.1, 1]], [1.95, [-0.44, 0.12, 0, 0.13, -0.12, 0, 1]], [2.5, [-0.44, 0.12, 0, 0.12, -0.07, 0, 1]], [2.9, [-3.4, 1.2, -1, 0.4, 0.8, 0.2, 1]]] // on upright screens, close on the lead. Nothing passes through the words: they are on the left on wide screens, at the bottom on upright ones
const CALLER = [[0.4, [1.02, -0.46, 1.62, -0.04, -0.28, 0.03, 0.76]], [0.8, [1.6, -3, 1.2, -0.6, -0.9, 0.4, 0.84]]]
const ASIDE = [CALLER[0], [0.8, [3.2, 0.6, 1.2, -0.2, -1.2, 0.3, 0.84]]]
const PAPER = [[2.5, [1.4, 3.3, -0.4, 0.7, -0.5, -0.4, 0.74]], [2.82, [0, 0, 0, -0.14, 0.1, 0.03, 0.74]], [2.98, [0, 0, 0, -0.12, 0.08, 0.03, 0.74]], [3.2, [-0.5, 0.03, -0.35, -0.12, 0.26, 0.05, 0.74]], [3.52, [-0.5, 0.03, -0.35, -0.12, 0.2, 0.05, 0.74]], [3.8, [-0.3, 3.4, -0.9, 0.6, 0.4, 0.2, 0.74]]]
const APP = [[3.2, [0.6, -0.05, 0.5, -0.06, -0.3, 0.02, 1.12]], [3.52, [0.6, -0.05, 0.5, -0.06, -0.22, 0.02, 1.12]], [3.95, [0.98, -0.3, 0.7, 0.12, -0.26, 0, 0.96]]]
const TILT = [0.16, 0.3]
const LAYERS = [['money', '#fbfcfa'], ['lock', '#fbfcfa'], ['data', '#fbfcfa'], ['cloud', '#12301a']]
export const REST = 0.25 // how far into a step it is best seen

const box = new Object3D()
const free = ([x, y, z, a, b, c, s]) => ({ p: new Vector3(x, y, z), q: new Quaternion().setFromEuler(new Euler(a, b, c)), s })
function spot(thing, at, size) { thing.updateMatrix(); box.position.set(...at); box.rotation.set(0, 0, 0); box.scale.setScalar(size); box.updateMatrix(); const p = new Vector3(), q = new Quaternion(), s = new Vector3(); box.matrix.clone().premultiply(thing.matrix).decompose(p, q, s); return { p, q, s: s.x } }
const SF = '-apple-system, "SF Pro Text", system-ui, sans-serif'
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** `ear(i)` gives the loudness heard i steps ago; `call` is the entry in calls.json. */
export async function openWork(host, ear, call, edge) {
  const s = studio(host), { renderer, scene, camera } = s
  try {
    await document.fonts.load('600 20px Urbanist')
    const [onLaptop, onPhone, onPaper, ...prints] = await Promise.all([screen(['crm'], renderer), screen(['homecall', 'homes', 'sketch'], renderer), screen(['sketch'], renderer), ...LAYERS.map(([n]) => flat(n, renderer))])
    if (innerWidth >= innerHeight) { s.key.shadow.mapSize.setScalar(768); Object.assign(s.key.shadow.camera, { left: -4.8, right: 4.8, top: 4.8, bottom: -4.8 }) } // wide enough for what slides away
    const root = new Group(); scene.add(root)
    const wall = new Mesh(new PlaneGeometry(30, 30), new ShadowMaterial({ color: '#1d3226', opacity: 0.2 })); wall.position.z = -1.5; wall.receiveShadow = true; scene.add(wall)
    const it = { laptop: laptop(onLaptop.map), phone: phone(onPhone.map), paper: sheet(onPaper.map), pen: pen(), voice: voice(s.small) }, plates = LAYERS.map(([, colour], i) => plate(prints[i], colour))
    root.add(...Object.values(it), ...plates)

    const bars = Array.from({ length: 58 }, (_, i) => { const n = call.env.length / 58, part = call.env.slice(Math.floor(i * n), Math.floor((i + 1) * n)); return (part.reduce((a, b) => a + b, 0) / part.length / 99) ** 1.4 })
    const HEARD = [5.2, 7, 10.6, 15.6, 18.2] // when the call says each fact, and when it is over
    function paintLaptop(b, t, at) { // t: which step, at: seconds into the call
      const { g } = b, k = clamp(at / call.secs)
      b.base('crm'); g.textAlign = 'right'; g.fillStyle = '#d3f04a'; g.font = '600 20px Urbanist, sans-serif'; g.fillText(clock(at), 1226, 259)
      bars.forEach((v, i) => { const h = 4 + v * 48; g.globalAlpha = i / 58 <= k ? 1 : 0.28; g.beginPath(); g.roundRect(658 + i * 9.8, 306 - h / 2, 4.6, h, 2.3); g.fill() }); g.globalAlpha = 1
      const said = (i, from, to) => (t < 1.2 ? ease(at, HEARD[i], HEARD[i] + 0.7) : ease(t, from, to)), booked = said(4, 2.06, 2.12)
      b.part('crm', 'live', { alpha: 1 - booked }); b.part('crm', 'booked', { alpha: booked }); b.part('crm', 'score', { alpha: said(3, 2.02, 2.07) })
      for (let i = 0; i < 4; i++) b.part('crm', `fact${i + 1}`, { wipe: said(i, 1.84 + i * 0.055, 1.94 + i * 0.055) })
      b.part('crm', 'sent', { alpha: said(4, 2.1, 2.16) })
    }
    function paintPhone(b, t, at) {
      const { g } = b
      if (t < 2) { b.base('homecall'); g.fillStyle = 'rgb(255 255 255 / .74)'; g.font = `400 20px ${SF}`; g.textAlign = 'center'; g.fillText(clock(at), b.w / 2, 176); return }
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
      area = W / H < 1 ? [0.5, 0.36, 0.98, 0.52] : [0.69, 0.51, 0.56, 0.84]
      scene.background?.dispose(); scene.background = backdrop(edge, '#f7faf4', [area[0], area[1]])
    }
    fit(); const watch = new ResizeObserver(fit); watch.observe(host)
    const show = (thing, keys, t, from = keys[0][0], to = keys.at(-1)[0]) => { thing.visible = t >= from && t <= to; if (thing.visible) place(thing, pose(t, keys)) }

    function render(t, seconds, look = [0, 0], first = 1, heard) { // heard: the call's own time while it plays
      const upright = W / H < 1, at = t < 1.2 ? heard ?? Math.min((seconds + 12) % (call.secs + 6), call.secs) : call.secs
      show(it.laptop, upright && t > 1.2 ? NEAR : LAPTOP, t, 0, 2.9); if (t > 0.85 && t < 1.55) it.laptop.visible = false
      if (it.laptop.visible) { it.laptop.userData.open(t < 1.2 ? first : ease(t, 1.55, 1.92)); onLaptop.paint(t < 1.2 ? `a${Math.floor(at * (HEARD.some((h) => at > h && at < h + 0.7) ? 30 : 5))}` : `b${Math.round(clamp(t, 1.8, 2.25) * 200)}`, (b) => paintLaptop(b, t, at)) }

      const ring = it.voice, grow = ease(t, 0.5, 0.98) * (1 - ease(t, 1.5, 1.92)); ring.visible = grow > 0.001
      if (ring.visible) {
        ring.userData.hear(ear, seconds, grow)
        ring.rotation.set(-0.16 + look[1] * 0.08, 0.5 + look[0] * 0.16 + Math.sin(seconds * 0.23) * 0.16 + (t < 1 ? 1 - ease(t, 0.5, 1) : -ease(t, 1.5, 2)) * 1.2, 0); ring.scale.setScalar(mix(0.6, 1, grow))
      }

      show(it.paper, PAPER, t); if (it.paper.visible) onPaper.paint(`${Math.round(clamp(t, 2.7, 3) * 500)}`, (b) => paintPaper(b, t))
      it.pen.visible = t > 2.62 && t < 3.12
      if (it.pen.visible) {
        const now = DRAW.find(([, , z]) => t < z) ?? DRAW.at(-1), k = clamp((t - now[1]) / (now[2] - now[1])), l = places.sketch.layers[now[0]], w = Math.sin(k * 38)
        const x = ((l.x + l.w * k) / 794 - 0.5) * 2.1, y = (0.5 - (l.y + l.h * (0.5 + w * 0.3)) / 1123) * 2.97, tip = spot(it.paper, [x, y, it.paper.userData.lift(x, y) + 0.006], 1.3), away = t < 2.9 ? 1 - ease(t, 2.62, 2.73) : ease(t, 2.99, 3.12)
        place(it.pen, [mix(tip.p.x, 2.6, away), mix(tip.p.y, 1.6, away), mix(tip.p.z, 1.6, away), 0.6, 0, -0.62 + w * 0.02, tip.s])
      }

      // the phone: on the call, then off the paper as the finished app
      it.phone.visible = t < 0.8 || t > 2.985
      if (t < 0.8) place(it.phone, pose(t, upright ? ASIDE : CALLER))
      else if (t < 3.2) { const from = spot(it.paper, [0, -0.155, mix(-0.1, 0.3, ease(t, 2.985, 3.05))], 1.303), to = free(APP[0][1]), k = ease(t, 3.03, 3.2); it.phone.position.lerpVectors(from.p, to.p, k); it.phone.quaternion.slerpQuaternions(from.q, to.q, k); it.phone.scale.setScalar(mix(from.s, to.s, k)) } else place(it.phone, pose(t, APP))
      if (it.phone.visible) onPhone.paint(t < 2 ? `c${Math.floor(at)}` : `h${Math.round(clamp(t, 3, 3.45) * 400)}`, (b) => paintPhone(b, t, at))

      // four layers come out from behind it
      plates.forEach((p, i) => {
        const k = land(t, 3.56 + i * 0.05, 4 + i * 0.05); p.visible = t > 3.56 + i * 0.05
        if (!p.visible) return
        place(p, [mix(0.6, -0.36 + i * 0.03, k), mix(-0.05, -0.68 + i * 0.425, k), 0.3 - i * 0.42, TILT[0] * k, TILT[1] * k, 0, mix(0.3, 1, k)]) // each a heading and a line higher than the one in front
      })

      const k0 = upright ? 1 - ease(t, 0.5, 1) : 0, [oy, oh] = above(H), my = mix(area[1], oy, k0), mh = mix(area[3], oh, k0) // the opening has more words under it
      camera.setViewOffset(W, H, (0.5 - area[0]) * W, (0.5 - my) * H, W, H)
      const [fw, fh] = pose(t, upright ? UPRIGHT : FRAME), tan = Math.tan((camera.fov * Math.PI) / 360), calm = 1 - ring.visible * grow
      camera.position.z = Math.max(fh / (2 * tan * mh), fw / (2 * tan * camera.aspect * area[2])) * mix(1.12, 1, first)
      root.rotation.set((look[1] * 0.05 + Math.sin(seconds * 0.5) * 0.012) * calm, (look[0] * 0.09 + Math.sin(seconds * 0.37) * 0.022) * calm, 0)
      renderer.render(scene, camera)
    }
    for (const t of [1.25, 2.25, 2.95, 3.25, 4.25, 0]) render(t, 0) // builds every material now, so nothing stutters later
    return { render, close() { watch.disconnect(); it.voice.customDepthMaterial.dispose(); s.close() } }
  } catch (e) { s.close(); throw e }
}
