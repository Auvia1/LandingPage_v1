// The caller's voice, as a ring of rods: each one is as long as the call was loud a moment ago.
import { BufferAttribute, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshDepthMaterial, MeshPhysicalMaterial, RGBADepthPacking } from 'three'

const N = 588, EARS = 48, TAU = Math.PI * 2, THICK = 0.0052

/** Rods of unit length: t along each one, a round cap at each end. */
function rods(sides) {
  const at = [], cap = [], side = [], index = [], rings = []
  for (const a of [0, 0.5, 1]) rings.push([0, -Math.cos(a * Math.PI / 2), Math.sin(a * Math.PI / 2)])
  for (const a of [1, 0.5, 0]) rings.push([1, Math.cos(a * Math.PI / 2), Math.sin(a * Math.PI / 2)])
  rings.forEach(([t, along, out], r) => { for (let s = 0; s <= sides; s++) { const a = (s / sides) * TAU; at.push(t, 0, 0); cap.push(along, out); side.push(Math.cos(a), Math.sin(a)); if (r && s) { const b = r * (sides + 1) + s, c = b - sides - 1; index.push(c - 1, c, b - 1, c, b, b - 1) } } })
  const foot = [], tip = []
  for (let i = 0; i < N; i++) { // three layers deep
    const layer = i % 3, a = ((i + 0.5) / N) * TAU + Math.PI / 2, c = Math.cos(a), n = Math.sin(a), r = 0.66 - layer * 0.05, z = (layer - 1) * 0.16, far = r + 0.6 - layer * 0.1
    foot.push(c * r, n * r, z); tip.push(c * far, n * far, z * 2.4)
  }
  const g = new InstancedBufferGeometry(); g.instanceCount = N; g.setIndex(index)
  for (const [name, data, size] of [['position', at, 3], ['normal', at, 3], ['cap', cap, 2], ['side', side, 2]]) g.setAttribute(name, new BufferAttribute(new Float32Array(data), size))
  for (const [name, data, size] of [['foot', foot, 3], ['tip', tip, 3], ['id', Array.from({ length: N }, (_, i) => i), 1]]) g.setAttribute(name, new InstancedBufferAttribute(new Float32Array(data), size))
  return g
}

const HEAD = `
attribute vec2 cap, side; attribute float id; attribute vec3 foot, tip;
uniform float grow, loud[${EARS}];
varying float vAlong, vTone;
float chance(float n) { return fract(sin(id * 12.9898 + n * 78.233) * 43758.5453); }
void rod(out vec3 at, out vec3 out_) {
  float a = (id + .5) / ${N}. * 2.; a = a > 1. ? 2. - a : a;
  float here = smoothstep(0., 1., clamp((grow - chance(1.) * .4) / .6, 0., 1.)); // each one comes and goes in its own time
  vec3 whole = (tip - foot) * (.1 + .9 * loud[int(a * ${EARS - 1}.)]) * here, T = normalize(tip - foot);
  vec3 X = normalize(cross(T, abs(T.z) < .9 ? vec3(0., 0., 1.) : vec3(1., 0., 0.))), Y = cross(T, X);
  out_ = normalize((X * side.x + Y * side.y) * cap.y + T * cap.x);
  at = foot + whole * position.x + out_ * ${THICK} * step(.001, here);
  vAlong = position.x; vTone = chance(6.);
}`

export function voice(small) {
  const uniforms = { grow: { value: 1 }, loud: { value: new Float32Array(EARS) } }
  const skin = new MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.95 })
  skin.onBeforeCompile = (m) => {
    Object.assign(m.uniforms, uniforms, { dark: { value: new Color('#0c2214') }, light: { value: new Color('#2f6b41') }, lime: { value: new Color('#c9f03a') } })
    m.vertexShader = m.vertexShader.replace('#include <common>', `#include <common>${HEAD}`).replace('#include <beginnormal_vertex>', 'vec3 spot, objectNormal; rod(spot, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = spot;')
    m.fragmentShader = m.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlong, vTone; uniform vec3 dark, light, lime;')
      .replace('#include <color_fragment>', 'float end = smoothstep(.93, .97, vAlong); diffuseColor.rgb = mix(mix(dark, light, vTone * .75 + vAlong * .25), lime, end);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += lime * end * .42;')
  }
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide })
  depth.onBeforeCompile = (m) => { Object.assign(m.uniforms, uniforms); m.vertexShader = m.vertexShader.replace('#include <common>', `#include <common>${HEAD}`).replace('#include <begin_vertex>', 'vec3 transformed, unused; rod(transformed, unused);') }
  const it = new Mesh(rods(small ? 6 : 8), skin); it.customDepthMaterial = depth; it.castShadow = it.receiveShadow = true; it.frustumCulled = false
  /** `ear(i)` gives the loudness heard i steps ago, 0 to 1. */
  it.userData.hear = (ear, seconds, grow) => {
    uniforms.grow.value = grow
    for (let i = 0; i < EARS; i++) uniforms.loud.value[i] = Math.max(ear(i), 0.12 + 0.07 * Math.sin(seconds * 1.7 - i * 0.42) + 0.05 * Math.sin(seconds * 2.9 + i * 0.9))
  }
  return it
}
