export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a, b, k) => a + (b - a) * k
/** 0 to 1 as t goes from a to b, easing at both ends. */
export const ease = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * k * (k * (k * 6 - 15) + 10) }
/** The same, but arriving softly. */
export const land = (t, a, b) => 1 - (1 - clamp((t - a) / (b - a))) ** 4

/** On an upright screen, where the opening picture fits: under the menu and above the words. As middle and height, in shares of the screen. */
export function above(H) { const top = 74 / H, low = Math.max(top + 0.2, 1 - 345 / H); return [(top + low) / 2, Math.min(0.56, low - top)] }
/** The part of the screen a film's picture sits in: middle x, middle y, width, height, in shares of the screen. */
export const area = (W, H) => (W < H ? [0.5, 0.375, 1, 0.56] : [0.69, 0.518, 0.59, 0.83])
/** Where the opening sits and how many pixels one unit takes, so the picture shown while the film loads lies exactly under it. */
export function opening(W, H, [fw, fh]) {
  const [x, y, w, h] = area(W, H), [oy, oh] = W < H ? above(H) : [y, h]
  return { x: x * W, y: oy * H, unit: Math.min((w * W) / fw, (oh * H) / fh) }
}
