// The photo studio both 3D films are shot in: softbox light, a seamless backdrop, and a few helpers for movement.
import { BackSide, CanvasTexture, Color, DirectionalLight, Mesh, MeshBasicMaterial, NeutralToneMapping, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SphereGeometry, SRGBColorSpace, VSMShadowMap, WebGLRenderer } from 'three'

import { ease, mix } from './ease.js'
export { clamp, ease, land, mix } from './ease.js'

/** A pose between keys: [[time, [x, y, z, turnX, turnY, turnZ, size]], …]. */
export function pose(t, keys) {
  if (t <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const k = ease(t, keys[i - 1][0], keys[i][0])
    return keys[i][1].map((v, n) => mix(keys[i - 1][1][n], v, k))
  }
  return keys.at(-1)[1]
}
export function place(thing, [x, y, z, a = 0, b = 0, c = 0, size = 1]) { thing.position.set(x, y, z); thing.rotation.set(a, b, c); thing.scale.setScalar(size) }

/** Light from softboxes, as reflections: what makes metal and glass look photographed. */
function softboxes(renderer) {
  const set = new Scene()
  const wall = new Mesh(new SphereGeometry(20, 32, 16), new MeshBasicMaterial({ side: BackSide, color: new Color(0.42, 0.46, 0.43) }))
  set.add(wall)
  const box = (w, h, at, power, tint = '#ffffff') => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power) }))
    m.position.set(...at); m.lookAt(0, 0, 0); set.add(m)
  }
  box(11, 5, [0, 11, 3], 7)
  box(3, 14, [-12, 2, 4], 6, '#f4fff6')
  box(1.6, 13, [11, 1, 6], 9, '#fffdf4')
  box(8, 3, [5, 5, -12], 5)
  box(14, 14, [0, -12, 0], 0.16)
  box(5, 9, [-4, -1, -13], 0.12)
  const maker = new PMREMGenerator(renderer), env = maker.fromScene(set, 0.015).texture
  maker.dispose()
  return env
}

/** Backdrop: a soft pool of light on seamless paper. `edge` is the page colour, so the picture has no border. */
export function backdrop(edge, middle, pool = [0.62, 0.42]) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512
  const g = c.getContext('2d'); g.fillStyle = edge; g.fillRect(0, 0, 512, 512)
  const r = g.createRadialGradient(pool[0] * 512, pool[1] * 512, 0, pool[0] * 512, pool[1] * 512, 330)
  r.addColorStop(0, middle); r.addColorStop(1, `${middle}00`); g.fillStyle = r; g.fillRect(0, 0, 512, 512)
  const fade = g.createLinearGradient(0, 0, 0, 512); fade.addColorStop(0, edge); fade.addColorStop(0.14, `${edge}00`); fade.addColorStop(0.86, `${edge}00`); fade.addColorStop(1, edge)
  g.fillStyle = fade; g.fillRect(0, 0, 512, 512)
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t
}

/** On an upright screen, where the opening picture fits: under the menu and above the words. As middle and height, in shares of the screen. */
export function above(H) { const top = 74 / H, low = Math.max(top + 0.2, 1 - 345 / H); return [(top + low) / 2, Math.min(0.56, low - top)] }

export function studio(host, { fov = 26, density = 2 } = {}) {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  const small = matchMedia('(max-width: 760px)').matches
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? Math.min(2, density) : density))
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = VSMShadowMap
  host.append(renderer.domElement)
  const scene = new Scene(); scene.environment = softboxes(renderer)
  const camera = new PerspectiveCamera(fov, 1, 0.1, 60)
  const key = new DirectionalLight('#fffdf6', 2.1); key.position.set(-2.4, 4.2, 8.5)
  key.castShadow = true; key.shadow.mapSize.setScalar(innerWidth < innerHeight ? 1024 : 512); key.shadow.radius = 16; key.shadow.blurSamples = 25; key.shadow.bias = -0.0004
  Object.assign(key.shadow.camera, innerWidth < innerHeight ? { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 22 } : { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 18 })
  scene.add(key)
  return {
    renderer, scene, camera, key, small,
    close() {
      scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose() } })
      scene.environment.dispose(); scene.background?.dispose?.(); renderer.dispose(); renderer.domElement.remove()
    },
  }
}
