// One bundle of fibres that becomes each thing we build. Every fibre is a curve of four points per shape; the graphics card bends it from one shape to the next.
import { BufferAttribute, Color, DataTexture, DoubleSide, FloatType, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshDepthMaterial, MeshPhysicalMaterial, PlaneGeometry, RGBAFormat, RGBADepthPacking, ShadowMaterial } from 'three'
import { above, backdrop, clamp, ease, mix, studio } from './studio.js'

const N = 588, SHAPES = 5, EARS = 48, TAU = Math.PI * 2
const chance = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v) }

// each returns four points, a thickness and how much its tip glows
const line = (a, b, thick, glow) => [a, a.map((v, n) => mix(v, b[n], 1 / 3)), a.map((v, n) => mix(v, b[n], 2 / 3)), b, thick, glow]
const around = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r]
const shapes = [
  (i) => { // strung between two rings, three layers deep, twisting at the waist
    const layer = i % 3, a = (Math.floor(i / 3) / (N / 3)) * TAU + layer * 0.35, r = [1.02, 0.8, 0.58][layer], h = [1.12, 1.2, 1.28][layer], twist = [2.35, -2.0, 2.6][layer]
    const p = (t) => { const w = mix(0.3, 1, Math.abs(t * 2 - 1) ** 1.7); return around(r * w, a + twist * t, mix(-h, h, t)) }
    const p0 = p(0), m1 = p(1 / 3), m2 = p(2 / 3), p3 = p(1) // a curve through all four
    return [p0, m1.map((v, n) => (-5 * p0[n] + 18 * v - 9 * m2[n] + 2 * p3[n]) / 6), m2.map((v, n) => (2 * p0[n] - 9 * m1[n] + 18 * v - 5 * p3[n]) / 6), p3, 0.0072, 0.32]
  },
  (i) => { const layer = i % 3, a = ((i + 0.5) / N) * TAU + Math.PI / 2, c = Math.cos(a), n = Math.sin(a), r = 0.66 - layer * 0.05, z = (layer - 1) * 0.16; return line([c * r, n * r, z], [c * (r + 0.6 - layer * 0.1), n * (r + 0.6 - layer * 0.1), z * 2.4], 0.0052, 1) }, // a voice, as a ring
  (i) => { // records in order
    const col = i % 28, row = Math.floor(i / 28), x = (col - 13.5) * 0.086, z = (row - 10) * 0.086
    const tall = 0.1 + 0.62 * Math.exp(-((x - 0.5) ** 2 + (z + 0.2) ** 2) * 2.4) + 0.34 * Math.exp(-((x + 0.7) ** 2 + (z - 0.35) ** 2) * 5) + chance(i, 3) * 0.07
    return line([x, -0.42, z], [x, -0.42 + tall, z], 0.0165, tall > 0.6 || chance(i, 4) > 0.965 ? 1 : 0)
  },
  (i) => { // from loose to exact, climbing
    const u = i / (N - 1), a = u * TAU * 2.6, loose = (1 - u) ** 3 * 0.5, far = 0.9 - u * 0.16, y = -1.12 + u * 2.24
    const off = (n) => (chance(i, n) - 0.5) * loose
    return line([Math.cos(a) * 0.14 + off(1), y + off(2), Math.sin(a) * 0.14 + off(3)], [Math.cos(a) * far + off(5), y + 0.1 + off(6), Math.sin(a) * far + off(7)], 0.0088, 1)
  },
  (i) => { // a frame that carries weight
    const axis = i % 3, at = Math.floor(i / 3), gap = 0.118, p = (at % 14 - 6.5) * gap, q = (Math.floor(at / 14) - 6.5) * gap, h = 0.84, s = gap / 2, tip = chance(i, 8) > 0.93 ? 1 : 0
    if (axis === 0) return line([-h, p, q], [h, p, q], 0.0155, tip)
    if (axis === 1) return line([p, -h, q + s], [p, h, q + s], 0.0155, tip)
    return line([p + s, q + s, -h], [p + s, q + s, h], 0.0155, tip)
  },
]
const TURN = [[0.42, 0.3, -0.34], [-0.16, 0.5, 0], [0.62, -0.66, 0], [0.34, 0.2, -0.16], [0.46, 0.66, 0]]
const FRAME = [[2.9, 3.05], [2.7, 2.75], [3.0, 2.2], [2.2, 2.7], [2.9, 2.9]] // what must fit: width, height

/** A rod of unit length: t along it, a round cap at each end. */
function rod(sides, steps) {
  const at = [], cap = [], side = [], index = [], rings = []
  for (const a of [0, 0.5, 1]) rings.push([0, -Math.cos(a * Math.PI / 2), Math.sin(a * Math.PI / 2)])
  for (let i = 1; i < steps; i++) rings.push([i / steps, 0, 1])
  for (const a of [1, 0.5, 0]) rings.push([1, Math.cos(a * Math.PI / 2), Math.sin(a * Math.PI / 2)])
  rings.forEach(([t, along, out], r) => { for (let s = 0; s <= sides; s++) { const a = (s / sides) * TAU; at.push(t, 0, 0); cap.push(along, out); side.push(Math.cos(a), Math.sin(a)); if (r && s) { const b = r * (sides + 1) + s, c = b - sides - 1; index.push(c - 1, c, b - 1, c, b, b - 1) } } })
  const g = new InstancedBufferGeometry(); g.instanceCount = N
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(at), 3))
  g.setAttribute('cap', new BufferAttribute(new Float32Array(cap), 2)); g.setAttribute('side', new BufferAttribute(new Float32Array(side), 2)); g.setIndex(index)
  g.setAttribute('id', new InstancedBufferAttribute(new Float32Array(N).map((_, i) => i), 1))
  return g
}

const HEAD = `
attribute vec2 cap, side; attribute float id;
uniform sampler2D curves; uniform float shape, clock, loud[${EARS}];
varying float vAlong, vGlow, vTone;
float chance(float n) { return fract(sin(id * 12.9898 + n * 78.233) * 43758.5453); }
void points(int s, out vec4 p[4]) {
  for (int n = 0; n < 4; n++) p[n] = texelFetch(curves, ivec2(s * 4 + n, int(id)), 0);
  float stretch = 1.;
  if (s == 1) { float a = (id + .5) / ${N}. * 2.; a = a > 1. ? 2. - a : a; stretch = .1 + .9 * loud[int(a * ${EARS - 1}.)]; }
  if (s == 2) stretch = .86 + .14 * sin(clock * 1.1 + p[0].x * 3. + p[0].z * 4.);
  for (int n = 1; n < 4; n++) p[n].xyz = p[0].xyz + (p[n].xyz - p[0].xyz) * stretch;
}
void bend(out vec3 at, out vec3 out_) {
  int from = int(floor(shape)); float all = shape - float(from), wait = chance(1.) * .45;
  float k = smoothstep(0., 1., clamp((all - wait) / .55, 0., 1.));
  vec4 a[4], b[4]; points(from, a); points(min(from + 1, ${SHAPES - 1}), b);
  vec3 p[4]; float away = sin(k * 3.14159);
  for (int n = 0; n < 4; n++) p[n] = mix(a[n].xyz, b[n].xyz, k);
  vec3 mid = (p[0] + p[3]) * .5, fling = normalize(mid + vec3(chance(2.) - .5, chance(3.) - .5, chance(4.) - .5)) * (.18 + .3 * chance(5.)); // between shapes each one shortens and swings wide
  for (int n = 0; n < 4; n++) p[n] = mix(p[n], mid + (p[n] - mid) * .55 + fling, away);
  float t = position.x, u = 1. - t, thick = mix(a[0].w, b[0].w, k);
  vec3 c = u*u*u*p[0] + 3.*u*u*t*p[1] + 3.*u*t*t*p[2] + t*t*t*p[3];
  vec3 T = normalize(3.*u*u*(p[1]-p[0]) + 6.*u*t*(p[2]-p[1]) + 3.*t*t*(p[3]-p[2]) + vec3(1e-6));
  vec3 X = normalize(cross(T, abs(T.z) < .9 ? vec3(0., 0., 1.) : vec3(1., 0., 0.))), Y = cross(T, X);
  out_ = normalize((X * side.x + Y * side.y) * cap.y + T * cap.x);
  at = c + out_ * thick;
  vAlong = t; vGlow = mix(a[3].w, b[3].w, k); vTone = chance(6.);
}`

/** `ear(i)` gives the loudness heard i steps ago, 0 to 1. */
export function openFibres(host, ear, edge) {
  const s = studio(host), { renderer, scene, camera } = s
  const data = new Float32Array(N * SHAPES * 4 * 4)
  shapes.forEach((make, f) => { for (let i = 0; i < N; i++) { const [a, b, c, d, thick, glow] = make(i); [a, b, c, d].forEach((p, n) => data.set([...p, n ? (n === 3 ? glow : 0) : thick], (i * SHAPES * 4 + f * 4 + n) * 4)) } })
  const curves = new DataTexture(data, SHAPES * 4, N, RGBAFormat, FloatType); curves.needsUpdate = true
  const uniforms = { curves: { value: curves }, shape: { value: 0 }, clock: { value: 0 }, loud: { value: new Float32Array(EARS) } }

  const skin = new MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.95 })
  skin.onBeforeCompile = (m) => {
    Object.assign(m.uniforms, uniforms, { dark: { value: new Color('#0c2214') }, light: { value: new Color('#2f6b41') }, lime: { value: new Color('#c9f03a') } })
    m.vertexShader = m.vertexShader.replace('#include <common>', `#include <common>${HEAD}`).replace('#include <beginnormal_vertex>', 'vec3 spot, objectNormal; bend(spot, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = spot;')
    m.fragmentShader = m.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlong, vGlow, vTone; uniform vec3 dark, light, lime;')
      .replace('#include <color_fragment>', 'float tip = vGlow > .01 ? smoothstep(1. - .07 * vGlow, 1. - .03 * vGlow, vAlong) : 0.; diffuseColor.rgb = mix(mix(dark, light, vTone * .75 + vAlong * .25), lime, tip);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += lime * tip * .42;')
  }
  const dark = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide })
  dark.onBeforeCompile = (m) => { Object.assign(m.uniforms, uniforms); m.vertexShader = m.vertexShader.replace('#include <common>', `#include <common>${HEAD}`).replace('#include <begin_vertex>', 'vec3 transformed, unused; bend(transformed, unused);') }

  const all = new Mesh(rod(s.small ? 6 : 8, s.small ? 16 : 26), skin); all.customDepthMaterial = dark; all.castShadow = all.receiveShadow = true; all.frustumCulled = false
  const root = new Group(); root.add(all); scene.add(root)
  const wall = new Mesh(new PlaneGeometry(30, 30), new ShadowMaterial({ color: '#1d3226', opacity: 0.2 })); wall.position.z = -1.5; wall.receiveShadow = true; scene.add(wall)

  let W, H, area
  const fit = () => {
    W = host.clientWidth || 1; H = host.clientHeight || 1; renderer.setSize(W, H, false); camera.aspect = W / H
    area = W / H < 1 ? [0.5, 0.36, 0.98, 0.52] : [0.69, 0.51, 0.56, 0.84]
    scene.background?.dispose(); scene.background = backdrop(edge, '#f7faf4', [area[0], area[1]])
  }
  fit(); const watch = new ResizeObserver(fit); watch.observe(host)

  return {
    render(shape, seconds, look = [0, 0], first = 1) {
      const from = Math.min(Math.floor(shape), SHAPES - 1), to = Math.min(from + 1, SHAPES - 1), k = ease(shape - from, 0, 1), between = (a) => a[from].map((v, n) => mix(v, a[to][n], k))
      uniforms.shape.value = Math.min(shape, SHAPES - 1); uniforms.clock.value = seconds
      for (let i = 0; i < EARS; i++) uniforms.loud.value[i] = Math.max(ear(i), 0.12 + 0.07 * Math.sin(seconds * 1.7 - i * 0.42) + 0.05 * Math.sin(seconds * 2.9 + i * 0.9))
      const [a, b, c] = between(TURN), [fw, fh] = between(FRAME), tan = Math.tan((camera.fov * Math.PI) / 360)
      root.rotation.set(a + look[1] * 0.08, b + look[0] * 0.16 + Math.sin(seconds * 0.23) * 0.16 + (1 - first) * 1.4, c)
      root.scale.setScalar(mix(0.7, 1, first))
      const k0 = W / H < 1 ? 1 - clamp(shape) : 0, [oy, oh] = above(H), my = mix(area[1], oy, k0), mh = mix(area[3], oh, k0)
      camera.setViewOffset(W, H, (0.5 - area[0]) * W, (0.5 - my) * H, W, H)
      camera.position.z = Math.max(fh / (2 * tan * mh), fw / (2 * tan * camera.aspect * area[2]))
      renderer.render(scene, camera)
    },
    close() { watch.disconnect(); curves.dispose(); dark.dispose(); s.close() },
  }
}
