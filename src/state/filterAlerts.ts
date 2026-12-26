import type { Alert, Filters } from '../types'

export const filterAlerts = (alerts: Alert[], { status, severity, source }: Filters) =>
  alerts.filter(
    (a) =>
      (!status || a.status === status) &&
      (!severity || a.severity === severity) &&
      (!source || a.source === source),
  )

/** ISO UTC strings sort chronologically as text; id breaks ties. */
export const sortNewestFirst = (alerts: Alert[]) =>
  [...alerts].sort(
    (a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id),
  )
