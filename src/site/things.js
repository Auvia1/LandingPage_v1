// The objects in the AUVIA story, in tenths of a metre: a phone is 1.5 tall.
import { AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, CanvasTexture, CapsuleGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, FrontSide, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, Path, PlaneGeometry, RepeatWrapping, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace, Vector2 } from 'three'
import places from './screens.json'

export { places }
const DENSITY = matchMedia('(max-width: 760px)').matches ? 0.5 : 0.75 // of the shot pictures; sharp enough on that screen, light enough to redraw

export function round(w, h, r) { // corners like a phone's: rounder than a quarter circle
  const s = new Shape(), x = w / 2, y = h / 2, k = r * 1.28, c = 0.36 * k
  s.moveTo(-x + k, -y); s.lineTo(x - k, -y); s.bezierCurveTo(x - c, -y, x, -y + c, x, -y + k)
  s.lineTo(x, y - k); s.bezierCurveTo(x, y - c, x - c, y, x - k, y)
  s.lineTo(-x + k, y); s.bezierCurveTo(-x + c, y, -x, y - c, -x, y - k)
  s.lineTo(-x, -y + k); s.bezierCurveTo(-x, -y + c, -x + c, -y, -x + k, -y)
  return s
}
export const slab = (w, h, r, deep, edge) => { const g = new ExtrudeGeometry(round(w - edge * 2, h - edge * 2, r - edge), { depth: deep - edge * 2, bevelThickness: edge, bevelSize: edge, bevelSegments: 8, curveSegments: 28 }); g.translate(0, 0, -deep / 2 + edge); return g }
function face(w, h, r) { // flat, with the picture stretched over it once
  const g = new ShapeGeometry(round(w, h, r), 28), p = g.attributes.position, uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / w + 0.5; uv[i * 2 + 1] = p.getY(i) / h + 0.5 }
  g.setAttribute('uv', new BufferAttribute(uv, 2)); return g
}
const put = (parent, geometry, material, at = [0, 0, 0], turn) => { const m = new Mesh(geometry, material); m.position.set(...at); if (turn) m.rotation.set(...turn); parent.add(m); return m }

const pictures = new Map()
/** Loads the shot pictures once. */
export function picture(name) {
  if (!pictures.has(name)) pictures.set(name, new Promise((yes, no) => { const i = new Image(); i.onload = () => i.decode().then(() => yes(i), () => yes(i)); i.onerror = () => no(new Error(`story/${name}.webp`)); i.src = `/story/${name}.webp` }))
  return pictures.get(name)
}

/** A screen whose parts can move. `paint(brush)` is called with helpers in the screen's own points. It waits for the first `wait` of its pictures; more() brings the others. */
export async function screen(ids, renderer, wait = ids.length) {
  const first = places[ids[0]], size = first.scale * DENSITY
  const c = document.createElement('canvas'); c.width = Math.round(first.w * size); c.height = Math.round(first.h * size)
  const g = c.getContext('2d'), map = new CanvasTexture(c)
  map.colorSpace = SRGBColorSpace; map.anisotropy = renderer.capabilities.getMaxAnisotropy()
  const shots = {}
  const load = (some) => Promise.all(some.flatMap((id) => [id, ...Object.keys(places[id].layers).map((l) => `${id}-${l}`)]).map(async (n) => { shots[n] = await picture(n) }))
  await load(ids.slice(0, wait))
  let last
  const brush = {
    g, w: first.w, h: first.h,
    base(id, alpha = 1, dx = 0) { g.globalAlpha = alpha; g.drawImage(shots[id], dx, 0, first.w, first.h); g.globalAlpha = 1 },
    part(id, name, { alpha = 1, dx = 0, dy = 0, grow = 1, wipe = 1, from = [0.5, 0.5] } = {}) {
      if (alpha <= 0 || wipe <= 0) return
      const p = places[id].layers[name]
      g.save(); g.globalAlpha = alpha; g.translate(p.x + p.w * from[0] + dx, p.y + p.h * from[1] + dy); g.scale(grow, grow)
      if (wipe < 1) { g.beginPath(); g.rect(-p.w * from[0], -p.h * from[1], p.w * wipe, p.h); g.clip() }
      g.drawImage(shots[`${id}-${name}`], -p.w * from[0], -p.h * from[1], p.w, p.h); g.restore()
    },
  }
  return { map, more: () => load(ids.slice(wait)), paint(key, draw) { if (key === last) return; last = key; g.setTransform(size, 0, 0, size, 0, 0); draw(brush); map.needsUpdate = true } }
}

const only = (material) => Object.assign(material, { toneMapped: false })
/** Glass in front of a screen: adds only what it reflects, so the colours behind it stay true. */
const glass = () => new MeshPhysicalMaterial({ color: '#000', roughness: 0.04, metalness: 0, envMapIntensity: 0.32, transparent: true, blending: AdditiveBlending, depthWrite: false })

export function phone(map) {
  const it = new Group(), W = 0.715, H = 1.512, D = 0.078
  const metal = new MeshPhysicalMaterial({ color: '#c3c8c1', metalness: 1, roughness: 0.2 })
  const black = new MeshPhysicalMaterial({ color: '#030403', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04 })
  const back = new MeshPhysicalMaterial({ color: '#2c4132', roughness: 0.42, metalness: 0.15, clearcoat: 0.35, clearcoatRoughness: 0.4 })
  put(it, slab(W, H, 0.112, D, 0.013), metal).castShadow = true
  put(it, face(W - 0.0135, H - 0.0135, 0.1055), black, [0, 0, D / 2 + 0.0012])
  const show = put(it, face(0.683, 1.4805, 0.0925), only(new MeshBasicMaterial({ map })), [0, 0, D / 2 + 0.0024])
  put(it, face(0.205, 0.0585, 0.0232), new MeshBasicMaterial({ color: '#000' }), [0, 0.696, D / 2 + 0.0036])
  put(it, new SphereGeometry(0.0125, 20, 12, 0, Math.PI * 2, 0, 0.5), new MeshPhysicalMaterial({ color: '#0b1230', roughness: 0.1, clearcoat: 1 }), [0.071, 0.696, D / 2 - 0.0065], [Math.PI / 2, 0, 0])
  put(it, face(W - 0.0135, H - 0.0135, 0.1055), glass(), [0, 0, D / 2 + 0.006]).renderOrder = 2
  put(it, face(W - 0.018, H - 0.018, 0.1), back, [0, 0, -D / 2 - 0.0012], [0, Math.PI, 0])
  const key = (x, y, long) => { const k = put(it, new CapsuleGeometry(0.0125, long, 6, 14), metal, [x, y, 0]); k.scale.set(0.55, 1, 1.25) }
  key(W / 2 + 0.001, 0.2, 0.17); key(-W / 2 - 0.001, 0.31, 0.1); key(-W / 2 - 0.001, 0.14, 0.1); key(-W / 2 - 0.001, 0.46, 0.035)
  const line = new MeshBasicMaterial({ color: '#4b524a' }) // the thin antenna breaks in the frame
  for (const [x, y] of [[W / 2, 0.56], [W / 2, -0.56], [-W / 2, 0.6], [-W / 2, -0.56]]) put(it, new PlaneGeometry(0.05, 0.007), line, [x + Math.sign(x) * 0.0006, y, 0], [0, (Math.sign(x) * Math.PI) / 2, 0])
  const bump = put(it, slab(0.33, 0.33, 0.085, 0.034, 0.012), new MeshPhysicalMaterial({ color: '#33493a', roughness: 0.25, clearcoat: 0.8 }), [0.165, 0.555, -D / 2 - 0.012])
  for (const [x, y] of [[0.075, 0.075], [0.075, -0.075], [-0.075, 0]]) {
    put(bump, new CylinderGeometry(0.066, 0.066, 0.03, 48), metal, [x, y, -0.02], [Math.PI / 2, 0, 0])
    put(bump, new CylinderGeometry(0.057, 0.057, 0.032, 48), new MeshPhysicalMaterial({ color: '#05070a', roughness: 0.05, clearcoat: 1, envMapIntensity: 0.25 }), [x, y, -0.021], [Math.PI / 2, 0, 0])
  }
  it.userData.show = show
  return it
}

export function tablet(map) {
  const it = new Group(), W = 2.48, H = 1.785, D = 0.06
  const metal = new MeshPhysicalMaterial({ color: '#868c84', metalness: 1, roughness: 0.34 })
  put(it, slab(W, H, 0.125, D, 0.014), metal).castShadow = true
  put(it, face(W - 0.018, H - 0.018, 0.117), new MeshPhysicalMaterial({ color: '#050605', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 }), [0, 0, D / 2 + 0.0012])
  put(it, face(2.31, 1.6053, 0.05), only(new MeshBasicMaterial({ map })), [0, 0, D / 2 + 0.0026])
  put(it, face(W - 0.018, H - 0.018, 0.117), glass(), [0, 0, D / 2 + 0.006]).renderOrder = 2
  const key = put(it, new CapsuleGeometry(0.01, 0.15, 6, 12), metal, [W / 2 - 0.2, H / 2, 0], [0, 0, Math.PI / 2]); key.scale.z = 1.3
  return it
}

/** A desktop display on its stand. Its origin is the middle of the screen. */
export function display(map) {
  const it = new Group(), W = 2.95, H = 1.878, D = 0.05, foot = -H / 2 - 0.4
  const metal = new MeshPhysicalMaterial({ color: '#a9b1a9', metalness: 0.6, roughness: 0.32 })
  put(it, slab(W, H, 0.066, D, 0.012), metal).castShadow = true
  put(it, face(W - 0.012, H - 0.012, 0.061), new MeshPhysicalMaterial({ color: '#030403', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04 }), [0, 0, D / 2 + 0.0012])
  put(it, face(2.87, 1.79375, 0.032), only(new MeshBasicMaterial({ map })), [0, 0, D / 2 + 0.0026])
  put(it, face(W - 0.012, H - 0.012, 0.061), glass(), [0, 0, D / 2 + 0.006]).renderOrder = 2
  const neck = round(0.74, 1.1, 0.02), hole = new Path(); hole.absarc(0, -0.27, 0.11, 0, Math.PI * 2); neck.holes.push(hole)
  put(it, new ExtrudeGeometry(neck, { depth: 0.03, bevelThickness: 0.006, bevelSize: 0.006, curveSegments: 40 }), metal, [0, foot + 0.55, -0.27], [0.12, 0, 0]).castShadow = true
  const base = put(it, slab(0.752, 0.6, 0.03, 0.034, 0.008), metal, [0, foot, -0.06], [-Math.PI / 2, 0, 0]); base.castShadow = base.receiveShadow = true
  return it
}

const ARCH = new Path2D('M30 212V120A98 98 0 0 1 226 120V212A22 22 0 0 1 182 212V120A54 54 0 0 0 74 120V212A22 22 0 0 1 30 212Z')
const SAID = 3 // canvas pixels for each point of a bubble
/** Words said on the phone, on a card of their own. One unit is one point of type. `say(k)` lights the words up to share k of them; `fade(a)` sets how solid it is. */
export function bubble({ text, name, mark, dark }, renderer) {
  const font = `${name ? 500 : 600} 15px Urbanist, sans-serif`, c = document.createElement('canvas'), g = c.getContext('2d'), left = name ? 54 : 32, widest = 214, tall = 20
  g.font = font
  const words = [], gap = g.measureText(' ').width; let x = 0, line = 0, wide = 0, letters = 0
  for (const w of text.split(' ')) { const m = g.measureText(w).width; if (x && x + m > widest) { x = 0; line++ } words.push([w, x, line, letters]); x += m + gap; letters += w.length + 1; wide = Math.max(wide, x - gap) }
  const top = name ? 31 : 11, W = Math.ceil(left + wide + 17), H = top + (line + 1) * tall + (name ? 12 : 10)
  c.width = W * SAID; c.height = H * SAID
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.anisotropy = renderer.capabilities.getMaxAnisotropy()
  const it = new Group(), r = name ? 19 : 14, body = new MeshPhysicalMaterial({ color: dark ? '#143a20' : '#f6f8f4', roughness: 0.35, clearcoat: 0.5, transparent: true, depthTest: false }), front = only(new MeshBasicMaterial({ map, transparent: true, depthTest: false })) // always in front, in the order they were said
  const card = put(it, slab(W, H, r, 7, 2), body); put(it, face(W - 1.6, H - 1.6, r - 0.8), front, [0, 0, 3.7])
  let last
  it.userData = {
    W, H, map,
    order(n) { it.children.forEach((m, i) => { m.renderOrder = 10 + n * 2 + i }) },
    fade(a) { it.visible = a > 0.01; body.opacity = front.opacity = a; card.castShadow = a > 0.6 },
    say(k) {
      const lit = words.filter((w) => w[3] <= k * letters).length
      if (lit === last) return; last = lit
      g.setTransform(SAID, 0, 0, SAID, 0, 0); g.fillStyle = dark ? '#143a20' : '#fdfefc'; g.fillRect(0, 0, W, H)
      if (name) {
        g.fillStyle = dark ? '#d3f04a' : '#d5e6cb'; g.beginPath(); g.arc(28, 28, 15, 0, 7); g.fill(); g.fillStyle = '#143a20'
        if (mark === 'arch') { g.save(); g.translate(28 - 8.9, 28 - 9.1); g.scale(0.0695, 0.0695); g.fill(ARCH); g.beginPath(); g.arc(128, 158, 27, 0, 7); g.fill(); g.restore() } else { g.font = '700 14px Urbanist, sans-serif'; g.textAlign = 'center'; g.fillText(mark, 28, 33); g.textAlign = 'left' }
        g.font = '600 12px Urbanist, sans-serif'; g.fillStyle = dark ? '#b9d6a5' : '#5d695f'; g.fillText(name, left, 24)
      } else { g.fillStyle = '#7fb52a'; g.beginPath(); g.arc(18, H / 2, 5, 0, 7); g.fill() }
      g.font = font; g.fillStyle = dark ? '#fff' : '#14221a'
      words.forEach(([w, wx, l], i) => { g.globalAlpha = i < lit ? 1 : 0.26; g.fillText(w, left + wx, top + l * tall + 14.5) }); g.globalAlpha = 1
      map.needsUpdate = true
    },
  }
  it.userData.order(0); it.userData.say(name ? 0 : 1); it.userData.fade(0)
  return it
}

/** An open laptop. Its origin is the middle of the screen when the lid stands straight up. */
export function laptop(map) {
  const it = new Group(), W = 2.74, H = 1.78, L = 1.84, foot = -H / 2 - 0.03
  const metal = new MeshPhysicalMaterial({ color: '#a3aaa3', metalness: 1, roughness: 0.38 }), black = new MeshPhysicalMaterial({ color: '#0b0d0b', roughness: 0.5, clearcoat: 0.3 })
  const lid = new Group(); lid.position.y = foot; it.add(lid)
  put(lid, slab(W, H, 0.09, 0.034, 0.012), metal, [0, H / 2 + 0.03, 0]).castShadow = true
  put(lid, face(W - 0.018, H - 0.018, 0.082), black, [0, H / 2 + 0.03, 0.0182])
  put(lid, face(2.62, 1.6375, 0.035), only(new MeshBasicMaterial({ map })), [0, H / 2 + 0.03, 0.0196])
  put(lid, face(W - 0.018, H - 0.018, 0.082), glass(), [0, H / 2 + 0.03, 0.022]).renderOrder = 2
  const deck = new Group(); deck.position.set(0, foot - 0.03, L / 2 + 0.02); deck.rotation.x = -Math.PI / 2; it.add(deck)
  put(deck, slab(W, L, 0.09, 0.062, 0.02), metal).castShadow = true
  put(deck, face(2.42, 0.96, 0.03), new MeshPhysicalMaterial({ color: '#3b413c', roughness: 0.6 }), [0, 0.33, 0.0316])
  put(deck, face(0.96, 0.6, 0.035), new MeshPhysicalMaterial({ color: '#949b94', metalness: 1, roughness: 0.3 }), [0, -0.52, 0.0318])
  const keys = [], line = (y, tall, widths) => { const gap = 0.018, unit = (2.38 - gap * (widths.length - 1)) / widths.reduce((a, b) => a + b); let x = -1.19; for (const w of widths) { keys.push([x + (w * unit) / 2, y, w * unit, tall]); x += w * unit + gap } }
  const one = (n) => Array(n).fill(1)
  line(0.765, 0.075, one(14)); line(0.63, 0.155, [...one(13), 1.5]); line(0.457, 0.155, [1.5, ...one(13)]); line(0.284, 0.155, [1.8, ...one(11), 1.8]); line(0.111, 0.155, [2.3, ...one(10), 2.3]); line(-0.062, 0.155, [1, 1, 1, 1.25, 5.6, 1.25, 1, 1, 1, 1])
  const all = new InstancedMesh(new BoxGeometry(1, 1, 0.018), black, keys.length); keys.forEach(([x, y, w, h], i) => all.setMatrixAt(i, new Matrix4().makeScale(w, h, 1).setPosition(x, y, 0.04))); deck.add(all)
  it.userData.open = (k) => { lid.rotation.x = Math.PI / 2 * (1 - k) - 0.24 * k } // 0 closed, 1 open
  return it
}

/** A flat panel with a picture on it. */
export function plate(map, colour) {
  const it = new Group(), W = 2, H = 0.8
  const body = put(it, slab(W, H, 0.075, 0.05, 0.014), new MeshPhysicalMaterial({ color: colour, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25 })); body.castShadow = body.receiveShadow = true
  put(it, face(W - 0.012, H - 0.012, 0.07), new MeshPhysicalMaterial({ map, roughness: 0.5, envMapIntensity: 0.7 }), [0, 0, 0.0262]).receiveShadow = true
  return it
}

export async function flat(name, renderer) { // a picture as a texture
  const t = new CanvasTexture(await picture(name)); t.colorSpace = SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t
}

/** A printed strip that can lie flat, wrap across (round a tube) or curl along (round a wrist). */
export function strip(label, band) {
  const N = 96, M = 24, g = new PlaneGeometry(1, 1, N, M)
  const uniform = { value: 0 }
  const make = (side) => {
    const m = new MeshPhysicalMaterial({ map: label, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.35, side, envMapIntensity: 0.75 })
    m.onBeforeCompile = (s) => { // cross from the tube label to the wristband
      s.uniforms.uBand = { value: band }; s.uniforms.uTurn = uniform
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uBand; uniform float uTurn;')
        .replace('#include <map_fragment>', side === BackSide ? 'diffuseColor.rgb = vec3(0.86, 0.88, 0.85);' : 'vec3 a = texture2D(map, vMapUv).rgb, b = texture2D(uBand, vMapUv).rgb; diffuseColor.rgb = mix(a, b, uTurn);')
    }
    return m
  }
  const it = new Group(), front = put(it, g, make(FrontSide)), back = put(it, g, make(BackSide))
  front.castShadow = true; back.castShadow = false
  const p = g.attributes.position
  it.userData.shape = ({ long, tall, across = 0, along = 0, turn = 0 }) => { // across and along are bends: 1 / radius
    uniform.value = turn
    for (let j = 0, i = 0; j <= M; j++) for (let n = 0; n <= N; n++, i++) {
      const u = (n / N - 0.5) * long, v = (0.5 - j / M) * tall
      let x = u, y = v, z = 0
      if (across > 0.001) { y = Math.sin(v * across) / across; z = (Math.cos(v * across) - 1) / across }
      if (along > 0.001) { x = Math.sin(u * along) / along; z = (Math.cos(u * along) - 1) / along }
      p.setXYZ(i, x, y, z)
    }
    p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere()
  }
  return it
}

const lathe = (points, material, parent, segments = 72) => put(parent, new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), segments), material)
const bowl = (r, y, n = 14) => Array.from({ length: n + 1 }, (_, i) => [Math.sin((i / n) * Math.PI / 2) * r, y - Math.cos((i / n) * Math.PI / 2) * r])

/** A blood tube, 1.9 long and lying along its own y. */
export function tube() {
  const it = new Group(), R = 0.17
  const clear = new MeshPhysicalMaterial({ color: '#fff', roughness: 0.02, transmission: 1, ior: 1.46, thickness: 0.05, attenuationColor: '#eaf5ee', attenuationDistance: 3, specularIntensity: 1 })
  const blood = new MeshPhysicalMaterial({ color: '#5c0508', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.9 })
  lathe([...bowl(R - 0.018, -0.75), [R - 0.018, 0.17], [R - 0.024, 0.182], [R - 0.05, 0.176], [0, 0.172]], blood, it)
  const wall = lathe([...bowl(R, -0.75), [R, 0.62], [R - 0.012, 0.62], [R - 0.012, -0.74]], clear, it); wall.castShadow = true
  const cap = new MeshPhysicalMaterial({ color: '#7d63b4', roughness: 0.36, clearcoat: 0.4, clearcoatRoughness: 0.3 })
  const c = lathe([[0.165, 0.5], [0.2, 0.5], [0.206, 0.51], [0.206, 0.845], [0.196, 0.865], [0.178, 0.872], [0.13, 0.872], [0.12, 0.86], [0.11, 0.82], [0, 0.815]], cap, it); c.castShadow = true
  const ribs = new CapsuleGeometry(0.0062, 0.27, 4, 8)
  for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2; put(it, ribs, cap, [Math.cos(a) * 0.2055, 0.675, Math.sin(a) * 0.2055]) }
  put(it, new CylinderGeometry(0.108, 0.108, 0.02, 40), new MeshPhysicalMaterial({ color: '#4a4350', roughness: 0.8 }), [0, 0.818, 0])
  return it
}

/** A strip of ten tablets in foil. */
export function blister(print) {
  const it = new Group(), W = 0.62, H = 1.42
  const c = document.createElement('canvas'); c.width = c.height = 32
  const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 32, 32); g.strokeStyle = '#c8c8c8'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 32); g.lineTo(32, 0); g.moveTo(0, 0); g.lineTo(32, 32); g.stroke()
  const press = new CanvasTexture(c); press.wrapS = press.wrapT = RepeatWrapping; press.repeat.set(26, 26) // the pressed pattern on real foil
  const foil = new MeshPhysicalMaterial({ color: '#aab3ae', metalness: 1, roughness: 0.36, bumpMap: press, bumpScale: 0.6, envMapIntensity: 0.72 })
  put(it, slab(W, H, 0.05, 0.012, 0.003), foil).castShadow = true
  put(it, face(W - 0.01, H - 0.01, 0.046), new MeshPhysicalMaterial({ map: print, metalness: 0.8, roughness: 0.4, bumpMap: press, bumpScale: 0.4, envMapIntensity: 0.62 }), [0, 0, -0.0075], [0, Math.PI, 0])
  const white = new MeshPhysicalMaterial({ color: '#e4e3da', roughness: 0.55, clearcoat: 0.15, envMapIntensity: 0.62 })
  const shell = new MeshPhysicalMaterial({ color: '#0a0c0b', roughness: 0.05, transparent: true, blending: AdditiveBlending, depthWrite: false, envMapIntensity: 0.5 })
  const pill = slab(0.2, 0.105, 0.052, 0.05, 0.02), dome = slab(0.235, 0.14, 0.069, 0.075, 0.034), rim = new MeshPhysicalMaterial({ color: '#6f7873', metalness: 1, roughness: 0.26, envMapIntensity: 0.7 })
  for (let y = 0; y < 5; y++) for (const x of [-0.145, 0.145]) {
    const at = [x, (y - 2) * 0.262, 0]
    put(it, face(0.248, 0.152, 0.075), rim, [at[0], at[1], 0.0068])
    put(it, pill, white, [at[0], at[1], 0.034]).castShadow = true
    put(it, new PlaneGeometry(0.0035, 0.07), new MeshBasicMaterial({ color: '#d5d3ca' }), [at[0], at[1], 0.0595])
    put(it, dome, shell, [at[0], at[1], 0.04]).renderOrder = 3
  }
  return it
}

export function card(map) {
  const it = new Group()
  put(it, slab(0.856, 0.54, 0.034, 0.011, 0.003), new MeshPhysicalMaterial({ color: '#0d302b', roughness: 0.4 })).castShadow = true
  put(it, face(0.852, 0.536, 0.032), new MeshPhysicalMaterial({ map, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.8 }), [0, 0, 0.0063])
  return it
}

/** A sheet of A4 with a slight curl. */
export function sheet(map) {
  const W = 2.1, H = 2.97, g = new PlaneGeometry(W, H, 24, 48), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / W, y = p.getY(i) / H; p.setZ(i, 0.12 * (y + 0.1) ** 3 * 8 * 0.35 + 0.05 * x * x * 4 * (0.4 + y)) }
  g.computeVertexNormals()
  const it = new Group()
  put(it, g, new MeshPhysicalMaterial({ map, roughness: 0.86, envMapIntensity: 0.62, side: DoubleSide })).castShadow = true
  it.userData.lift = (x, y) => 0.12 * (y / H + 0.1) ** 3 * 8 * 0.35 + 0.05 * (x / W) ** 2 * 4 * (0.4 + y / H)
  return it
}

/** A lacquered pen. Its tip is at the origin and it points down. */
export function pen() {
  const it = new Group()
  const lacquer = new MeshPhysicalMaterial({ color: '#0d2114', roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.04 }), steel = new MeshPhysicalMaterial({ color: '#d9dcd6', metalness: 1, roughness: 0.16 })
  lathe([[0, 0], [0.004, 0.004], [0.006, 0.03], [0.02, 0.11], [0.026, 0.14]], steel, it)
  lathe([[0.026, 0.14], [0.034, 0.22], [0.041, 0.42], [0.043, 0.72]], lacquer, it).castShadow = true
  lathe([[0.043, 0.72], [0.0465, 0.724], [0.0465, 0.752], [0.043, 0.756]], steel, it)
  lathe([[0.0445, 0.756], [0.0445, 1.2], [0.041, 1.32], [0.03, 1.36], [0, 1.366]], lacquer, it).castShadow = true
  const clip = put(it, new CapsuleGeometry(0.0075, 0.36, 6, 12), steel, [0, 1.1, 0.054]); clip.scale.x = 1.7
  return it
}

/** The AUVIA arch as a piece of sculpture, with its light. */
export function arch(colour) {
  const it = new Group(), s = new Shape(), r = 0.98, q = 0.54, w = 0.44, foot = -0.92
  s.moveTo(-r, foot); s.lineTo(-r, 0); s.absarc(0, 0, r, Math.PI, 0, true); s.lineTo(r, foot); s.absarc(r - w / 2, foot, w / 2, 0, Math.PI, true); s.lineTo(q, 0); s.absarc(0, 0, q, 0, Math.PI, false); s.lineTo(-q, foot); s.absarc(-r + w / 2, foot, w / 2, 0, Math.PI, true)
  const g = new ExtrudeGeometry(s, { depth: 0.24, bevelThickness: 0.07, bevelSize: 0.07, bevelOffset: -0.07, bevelSegments: 14, curveSegments: 72 }); g.translate(0, 0, -0.12)
  const body = put(it, g, new MeshPhysicalMaterial({ color: colour, roughness: 0.52, clearcoat: 0.18, clearcoatRoughness: 0.5, envMapIntensity: 0.85 })); body.castShadow = body.receiveShadow = true
  const light = new MeshPhysicalMaterial({ color: '#bfe02a', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, emissive: '#9ccc12', emissiveIntensity: 0.35 })
  const orb = put(it, new SphereGeometry(0.27, 64, 48), light, [0, -0.38, 0.1]); orb.castShadow = true
  it.userData.orb = orb
  return it
}
export { put }
