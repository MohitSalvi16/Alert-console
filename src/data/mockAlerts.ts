import { SEVERITIES, SOURCES, STATUSES } from '../types'
import type { Alert, HistoryEntry, Status } from '../types'

const MINUTE = 60_000
const NEWEST = Date.parse('2026-08-18T06:00:00Z')

const iso = (ms: number) => new Date(ms).toISOString()

/** Small seeded PRNG (mulberry32), so every reload shows the same data. */
function createRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function buildHistory(status: Status, createdMs: number, random: () => number) {
  const history: HistoryEntry[] = [{ state: 'OPEN', ts: iso(createdMs) }]
  let ts = createdMs
  const add = (state: Status, note?: string) => {
    ts += Math.ceil(5 + random() * 40) * MINUTE
    history.push({ state, ts: iso(ts), ...(note && { note }) })
  }

  if (status === 'OPEN') return history
  if (status === 'ESCALATED' || random() < 0.5) add('ESCALATED')
  if (status === 'AUTO_CLOSED') add('AUTO_CLOSED')
  if (status === 'RESOLVED') add('RESOLVED', 'Service recovered after restart')
  return history
}

export function generateAlerts(count = 60, seed = 42): Alert[] {
  const random = createRandom(seed)
  const pick = <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)]

  return Array.from({ length: count }, (_, i): Alert => {
    const id = `AL-${String(i + 1).padStart(3, '0')}`
    // AL-042 is the assignment's worked example, so its values are fixed.
    const isExample = id === 'AL-042'
    const status = isExample ? 'ESCALATED' : pick(STATUSES)
    const createdMs = isExample
      ? Date.parse('2026-08-17T22:10:00Z')
      : NEWEST - Math.floor(random() * 3 * 24 * 60) * MINUTE

    return {
      id,
      source: isExample ? 'billing-svc' : pick(SOURCES),
      severity: isExample ? 'HIGH' : pick(SEVERITIES),
      status,
      createdAt: iso(createdMs),
      history: buildHistory(status, createdMs, random),
    }
  })
}
