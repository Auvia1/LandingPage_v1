// One audio element for the whole site: starting a call stops the one before it.
import { useSyncExternalStore } from 'react'
import { motionValue } from 'motion/react'
import calls from './calls.json'

export { calls }
export const progress = motionValue(0) // 0 to 1 through the call that is loaded

const STEP = 0.05 // seconds per loudness value, as in scripts/build_calls.py
const idle = { id: null, playing: false, turn: -1, failed: false }
let state = idle
let audio
const listeners = new Set()

const set = (next) => {
  const merged = { ...state, ...next }
  if (Object.keys(merged).every((k) => merged[k] === state[k])) return
  state = merged
  listeners.forEach((l) => l())
}

/** Loudness (0 to 1) of the loaded call, `ago` seconds before what is heard now. */
export function loudness(ago = 0) {
  if (!state.playing) return 0
  const { env } = calls[state.id]
  const at = (audio.currentTime - ago) / STEP
  const i = Math.floor(at)
  if (i < 0 || i + 1 >= env.length) return 0
  return (env[i] + (env[i + 1] - env[i]) * (at - i)) / 99
}

/** Index of the last turn that has started at `time`. */
export const turnAt = (id, time) => calls[id].turns.findLastIndex((t) => time >= t.from - 0.1)

function tick() {
  if (!state.playing) return
  progress.set(audio.currentTime / calls[state.id].secs)
  set({ turn: turnAt(state.id, audio.currentTime) })
  requestAnimationFrame(tick)
}

function element() {
  if (audio) return audio
  audio = new Audio()
  audio.addEventListener('playing', () => { set({ playing: true, failed: false }); requestAnimationFrame(tick) })
  audio.addEventListener('pause', () => set({ playing: false }))
  audio.addEventListener('ended', () => { progress.set(1); set({ playing: false, turn: calls[state.id].turns.length - 1 }) })
  audio.addEventListener('error', () => set({ playing: false, failed: true }))
  return audio
}

/** Seconds into the loaded call. */
export const now = () => audio?.currentTime ?? 0

export function toggle(id) {
  const a = element()
  if (state.id === id && state.playing) return a.pause()
  if (state.id !== id) {
    a.src = `/calls/${id}.m4a`
    progress.set(0)
    set({ ...idle, id })
  } else if (state.failed) a.load()
  a.play().catch((e) => { if (e.name !== 'AbortError') set({ playing: false, failed: true }) })
}

export function seek(id, share) {
  if (state.id !== id) return toggle(id)
  element().currentTime = share * calls[id].secs
  progress.set(share)
  set({ turn: turnAt(id, share * calls[id].secs) })
}

export function stop() {
  audio?.pause()
  progress.set(0)
  set(idle)
}

const subscribe = (l) => (listeners.add(l), () => listeners.delete(l))
/** The sound state as seen by one call: is it loaded, is it playing, which turn is it at. */
export function useCall(id) {
  const s = useSyncExternalStore(subscribe, () => state)
  const mine = s.id === id
  return { loaded: mine, playing: mine && s.playing, turn: mine ? s.turn : -1, failed: mine && s.failed }
}
export const useSound = () => useSyncExternalStore(subscribe, () => state)
