export const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const
export const STATUSES = ['OPEN', 'ESCALATED', 'AUTO_CLOSED', 'RESOLVED'] as const
export const SOURCES = ['tracking-svc', 'billing-svc', 'auth-svc'] as const

export type Severity = (typeof SEVERITIES)[number]
export type Status = (typeof STATUSES)[number]
export type Source = (typeof SOURCES)[number]

export interface HistoryEntry {
  state: Status
  /** ISO 8601, UTC */
  ts: string
  note?: string
}

export interface Alert {
  id: string
  source: Source
  severity: Severity
  status: Status
  createdAt: string
  /** Oldest first. The last entry always matches `status`. */
  history: HistoryEntry[]
}

/** An empty string means "no filter". */
export interface Filters {
  status: Status | ''
  severity: Severity | ''
  source: Source | ''
}

export const NO_FILTERS: Filters = { status: '', severity: '', source: '' }

export const isResolvable = (alert: Alert) =>
  alert.status === 'OPEN' || alert.status === 'ESCALATED'
