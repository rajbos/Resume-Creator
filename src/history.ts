export interface History<T> {
  past: T[]
  present: T
  future: T[]
  lastKey?: string
  lastTime: number
}

const LIMIT = 100
const COALESCE_MS = 800

export const createHistory = <T>(present: T): History<T> => ({ past: [], present, future: [], lastTime: 0 })

/** Records a change. Quick successive changes with the same key (typing) form one undo step. */
export function record<T>(h: History<T>, next: T, key: string | undefined, now: number): History<T> {
  if (next === h.present) return h
  const merge = key !== undefined && key === h.lastKey && now - h.lastTime < COALESCE_MS && h.past.length > 0
  return {
    past: merge ? h.past : [...h.past, h.present].slice(-LIMIT),
    present: next,
    future: [],
    lastKey: key,
    lastTime: now,
  }
}

export function undo<T>(h: History<T>): History<T> {
  if (!h.past.length) return h
  return { past: h.past.slice(0, -1), present: h.past.at(-1)!, future: [h.present, ...h.future], lastTime: 0 }
}

export function redo<T>(h: History<T>): History<T> {
  if (!h.future.length) return h
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), lastTime: 0 }
}
