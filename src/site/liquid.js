// The NexovAI wordmark, poured. Drops fall, fill the letters and settle into exactly the wordmark the page uses.
import { clamp, ease, mix } from './ease.js'

const WORD = 'NexovAI', EM = innerWidth < 760 ? 100 : 200, PAD = EM * 0.3, FAR = 1e10
// a pour, in parts of its length: each drop waits its turn, falls, then runs along the strokes and swells to their full width
const ORDER = [2, 5, 0, 4, 1, 6, 3], TURN = 0.055, FALL = 0.22, RUN = 0.26, SWELL = 0.13
const FONT = (size) => `700 ${size}px Urbanist, sans-serif`

/** How far each point is from a letter's edge, in ems; negative inside. */
function measure() {
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })
  g.font = FONT(EM); g.letterSpacing = `${-0.04 * EM}px`
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = g.measureText(WORD), wide = g.measureText(WORD).width
  const W = c.width = Math.ceil(wide) + PAD * 2, H = c.height = Math.ceil(up + down) + PAD * 2
  g.font = FONT(EM); g.letterSpacing = `${-0.04 * EM}px`; g.fillText(WORD, PAD, PAD + up)
  const ink = g.getImageData(0, 0, W, H).data, out = new Float64Array(W * H), inn = new Float64Array(W * H)
  for (let i = 0; i < W * H; i++) { const a = ink[i * 4 + 3] / 255; out[i] = a >= 1 ? 0 : a <= 0 ? FAR : Math.max(0, 0.5 - a) ** 2; inn[i] = a >= 1 ? FAR : a <= 0 ? 0 : Math.max(0, a - 0.5) ** 2 }
  const f = new Float64Array(Math.max(W, H)), v = new Int32Array(f.length), z = new Float64Array(f.length + 1)
  const pass = (grid, start, step, n) => { // Felzenszwalb and Huttenlocher's distance transform, one line at a time
    v[0] = 0; z[0] = -FAR; z[1] = FAR; f[0] = grid[start]
    for (let q = 1, k = 0, s; q < n; q++) { f[q] = grid[start + q * step]; do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2 } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = FAR }
    for (let q = 0, k = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; grid[start + q * step] = f[r] + (q - r) ** 2 }
  }
  for (const grid of [out, inn]) { for (let x = 0; x < W; x++) pass(grid, x, W, H); for (let y = 0; y < H; y++) pass(grid, y * W, 1, W) }
  // two values per point: the distance, and how high the liquid stands there, blurred so its surface has no creases
  let high = new Float32Array(W * H).map((_, i) => Math.sqrt(1 - (1 - Math.min(1, Math.sqrt(inn[i]) / (EM * 0.075))) ** 2))
  const blur = (src, step, line, n, lines, r) => { const to = new Float32Array(src.length); for (let l = 0; l < lines; l++) { let sum = 0; const at = l * line; for (let i = -r; i < n; i++) { if (i + r < n) sum += src[at + (i + r) * step]; if (i - r - 1 >= 0) sum -= src[at + (i - r - 1) * step]; if (i >= 0) to[at + i * step] = sum / (2 * r + 1) } } return to }
  for (let i = 0; i < 3; i++) high = blur(blur(high, 1, W, W, H, EM / 50), W, 1, H, W, EM / 50)
  // each drop lands on the first stroke below it
  const letters = [...WORD].map((_, i) => {
    const x = Math.round(PAD + (g.measureText(WORD.slice(0, i)).width + g.measureText(WORD.slice(0, i + 1)).width) / 2)
    let y = 0; while (inn[y * W + x] < (EM * 0.04) ** 2 && y < H - 2) y++
    while (inn[(y + 1) * W + x] > inn[y * W + x]) y++
    return [(x - PAD) / EM, (y - PAD) / EM]
  })
  // when the liquid reaches each point: it runs through ink, hardly at all across the gaps between letters (fast sweeping)
  const when = new Float32Array(W * H).fill(9)
  letters.forEach(([x, y], i) => { when[Math.round(PAD + y * EM) * W + Math.round(PAD + x * EM)] = ORDER[i] * TURN + FALL })
  for (let sweep = 0; sweep < 12; sweep++) {
    const right = sweep % 2 === 0, down = sweep % 4 < 2
    for (let j = 1; j < H - 1; j++) for (let i = 1, y = (down ? j : H - 1 - j) * W; i < W - 1; i++) {
      const at = y + (right ? i : W - 1 - i), h = Math.min(when[at - 1], when[at + 1]), v = Math.min(when[at - W], when[at + W])
      if (h > 8 && v > 8) continue
      const cost = RUN / EM * (inn[at] > 0 ? 1 : 25), gap = Math.abs(h - v), t = gap >= cost ? Math.min(h, v) + cost : (h + v + Math.sqrt(2 * cost * cost - gap * gap)) / 2
      if (t < when[at]) when[at] = t
    }
  }
  const field = new Float32Array(W * H * 4)
  for (let i = 0; i < W * H; i++) { field[i * 4] = (Math.sqrt(out[i]) - Math.sqrt(inn[i])) / EM; field[i * 4 + 1] = high[i]; field[i * 4 + 2] = when[i] }
  return { field, W, H, letters, wide: wide / EM, tall: (up + down) / EM, split: g.measureText('Nexov').width / EM - 0.11, base: up / EM }
}

const VERT = '#version 300 es\nin vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }'
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D field; uniform vec2 screen, size, origin; uniform vec3 drop[7]; uniform vec3 ink, ink2;
uniform float em, pad, split, base, pour, merge, wave, clock, gloss, soak; out vec4 colour;
float smin(float a, float b, float k) { k = max(k, 1e-4); float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
vec2 sway(vec2 p) { return p + wave * vec2(.5 * sin(p.y * 9. + clock * 7.), sin(p.x * 7. - clock * 9.)); }
vec3 look(vec2 p) { return texture(field, clamp(p + pad, vec2(0.), size) / size).rgb; }
vec2 tail(vec2 p, vec3 d) { vec2 q = p - d.xy; q.y *= q.y < 0. ? .62 : 1.; return q; } // a tail above each falling drop
float liquid(vec2 p) {
  vec2 w = sway(p), q = clamp(w + pad, vec2(0.), size); vec3 l = look(w);
  float d = l.r + length(w + pad - q) + .085 * (1. - smoothstep(0., ${SWELL}, pour - l.b)) + .16 * (1. - smoothstep(-.03, .02, pour - l.b));
  for (int i = 0; i < 7; i++) if (drop[i].z > 0.) d = smin(d, length(tail(p, drop[i])) - drop[i].z, merge * min(1., drop[i].z * 12.));
  return d;
}
float height(vec2 p) {
  vec3 l = look(sway(p)); float h = l.g * smoothstep(-.02, ${SWELL}, pour - l.b);
  for (int i = 0; i < 7; i++) if (drop[i].z > 0.) { vec2 q = tail(p, drop[i]); float r = drop[i].z + .01; h = -smin(-h, -9. * (r - dot(q, q) / r), .5 * min(1., r * 8.)); }
  return h;
}
void main() {
  vec2 p = (vec2(gl_FragCoord.x, screen.y - gl_FragCoord.y) - origin) / em;
  float d = liquid(p), px = 1. / em, cover = smoothstep(px * .7, -px * .7, d);
  if (cover <= 0.) { colour = vec4(0.); return; }
  float e = .007;
  vec2 slope = vec2(height(p + vec2(e, 0.)) - height(p - vec2(e, 0.)), height(p + vec2(0., e)) - height(p - vec2(0., e))) / (2. * e);
  vec3 n = normalize(vec3(-slope * .075, 1.)), tint = mix(ink, ink2, smoothstep(-.006, .006, p.x - split - .365 * clamp(base - p.y, 0., .5)));
  float up = -n.y, side = -n.x;
  // a softbox overhead, a strip light at the left, light passing through at the bottom edge
  vec3 wet = tint * (.72 + .5 * smoothstep(-.6, .7, up)) + tint * 1.5 * smoothstep(.3, .75, -up) * .7;
  wet += vec3(.95, 1., .93) * (.55 * smoothstep(.42, .56, up) * smoothstep(.86, .7, up) + .3 * smoothstep(.55, .68, side) * smoothstep(.9, .78, side));
  wet += pow(max(dot(n, normalize(vec3(-.4, -.55, .73))), 0.), 60.) * .55;
  colour = vec4(mix(tint, wet, gloss), 1.) * cover * soak;
}`

let word
/** Draws on `canvas`. draw() takes where the wordmark's box is (x, y, em in canvas pixels) and how far the pour is, 0 to 1. */
export async function openLiquid(canvas, { ink = '#333949', ink2 = '#799f25' } = {}) {
  await document.fonts.load(FONT(100), WORD)
  word ||= measure()
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false })
  if (!gl) throw new Error('No WebGL')
  const shader = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s }
  const prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog)
  const u = (n) => gl.getUniformLocation(prog, n), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, word.W, word.H, 0, gl.RGBA, gl.FLOAT, word.field)
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
  gl.uniform2f(u('size'), word.W / EM, word.H / EM); gl.uniform1f(u('pad'), PAD / EM); gl.uniform1f(u('split'), word.split); gl.uniform1f(u('base'), word.base)
  gl.uniform3fv(u('ink'), rgb(ink)); gl.uniform3fv(u('ink2'), rgb(ink2))
  const set = Object.fromEntries(['screen', 'origin', 'em', 'drop', 'pour', 'merge', 'wave', 'clock', 'gloss', 'soak'].map((n) => [n, u(n)]))
  const drops = new Float32Array(21)
  return {
    wide: word.wide, tall: word.tall,
    draw({ x, y, em, pour = 1, seconds = 0, gloss = 1, ripple = 0, from = 2.4, soak = 1 }) {
      word.letters.forEach(([cx, cy], i) => {
        const wait = ORDER[i] * TURN, fall = clamp((pour - wait) / FALL), r = 0.11 + (ORDER[i] % 3) * 0.018
        drops.set([cx, cy - from * (1 - fall * fall), pour <= wait ? 0 : r * (1 - ease(pour, wait + FALL, wait + FALL + 0.2))], i * 3)
      })
      const settle = clamp((pour - 0.3) / 0.7)
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform2f(set.screen, canvas.width, canvas.height); gl.uniform2f(set.origin, x, y); gl.uniform1f(set.em, em)
      gl.uniform3fv(set.drop, drops); gl.uniform1f(set.merge, mix(0.13, 0.03, settle)); gl.uniform1f(set.pour, pour < 1 ? pour : 9); gl.uniform1f(set.clock, seconds)
      gl.uniform1f(set.wave, (pour < 1 ? 0.05 * Math.min(1, pour * 3) * (1 - settle) ** 1.6 : 0) + ripple); gl.uniform1f(set.gloss, gloss); gl.uniform1f(set.soak, soak)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    close() { gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}
