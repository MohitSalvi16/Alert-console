import type { Severity, Status } from '../types'

export const SeverityChip = ({ severity }: { severity: Severity }) => (
  <span className={`chip severity-${severity.toLowerCase()}`}>{severity}</span>
)

export const StatusChip = ({ status }: { status: Status }) => (
  <span className={`chip status-${status.toLowerCase()}`}>{status}</span>
)
