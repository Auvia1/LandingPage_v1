export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a, b, k) => a + (b - a) * k
/** 0 to 1 as t goes from a to b, easing at both ends. */
export const ease = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * k * (k * (k * 6 - 15) + 10) }
/** The same, but arriving softly. */
export const land = (t, a, b) => 1 - (1 - clamp((t - a) / (b - a))) ** 4
