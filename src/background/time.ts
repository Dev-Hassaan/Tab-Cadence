/** More than this since the last tick means Chrome was closed or the PC slept (3 flush periods). */
export const MAX_GAP_MS = 90_000
/** Coming back to the same site after this long counts as a new visit. */
export const NEW_VISIT_AFTER_MS = 5 * 60_000

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export interface DayChunk {
  dateKey: string
  seconds: number
  startMs: number
  endMs: number
}

/** Splits a run of whole seconds into one chunk per local day. */
export function splitByDay(fromMs: number, seconds: number): DayChunk[] {
  const chunks: DayChunk[] = []
  let cursorMs = fromMs
  let remaining = seconds

  while (remaining > 0) {
    const cursor = new Date(cursorMs)
    const nextMidnight = new Date(
      cursor.getFullYear(),
      cursor.getMonth(),
      cursor.getDate() + 1,
    ).getTime()
    const chunk = Math.min(remaining, Math.max(1, Math.ceil((nextMidnight - cursorMs) / 1000)))
    const endMs = cursorMs + chunk * 1000

    chunks.push({ dateKey: getLocalDateKey(cursor), seconds: chunk, startMs: cursorMs, endMs })
    cursorMs = endMs
    remaining -= chunk
  }

  return chunks
}
