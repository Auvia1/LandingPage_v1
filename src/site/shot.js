// The pictures of two calls were drawn to the second for a slower reading. These are the seconds they were drawn for, line by line;
// when a call is recorded again, its pictures stretch or shrink to meet each line, so nothing has to be redrawn.
const JOURNEY = { secs: 110.03, pings: [30.84, 103.56], turns: [[2.9, 6.42], [6.92, 12.51], [12.81, 19.15], [19.6, 22.85], [23.05, 24.87], [25.27, 26.89], [27.24, 32.17], [32.72, 35.57], [37.87, 42.2], [42.6, 47.45], [47.8, 50.54], [51.04, 54.43], [54.83, 58.04], [60.44, 69.22], [69.82, 71.9], [74.2, 78.03], [80.33, 85.45], [85.9, 87.64], [88.34, 90.35], [92.65, 98.83], [99.23, 102.06], [105.06, 108.43]] }
const HOME = { secs: 19.22, turns: [[0.5, 4.24], [4.54, 7.19], [7.54, 13.38], [13.88, 16.3], [16.5, 18.77]] }

/** Turns the call's own seconds into the picture's, and back. `call` is the entry in calls.json. */
function retime(call, shot) {
  if (call.turns.length !== shot.turns.length) throw new Error('A line was added or removed: the pictures need new times')
  const knots = [[0, 0], ...call.turns.flatMap((x, i) => [[x.from, shot.turns[i][0]], [x.to, shot.turns[i][1]]]), ...(shot.pings ?? []).map((at, i) => [call.pings[i], at]), [call.secs, shot.secs]].sort((a, b) => a[0] - b[0])
  const across = (a, b) => (t) => { // past the last line both run at the same speed
    let i = knots.findLastIndex((k) => t >= k[a]); if (i < 0) i = 0
    const k = knots[i], next = knots[i + 1]
    return next ? k[b] + ((t - k[a]) / (next[a] - k[a])) * (next[b] - k[b]) : k[b] + t - k[a]
  }
  return { toShot: across(0, 1), toSound: across(1, 0), turns: call.turns.map((x, i) => ({ ...x, from: shot.turns[i][0], to: shot.turns[i][1] })), secs: shot.secs }
}
export const journeyShot = (call) => retime(call, JOURNEY)
export const homeShot = (call) => retime(call, HOME)
