import { useRef } from 'react'
import type { PendingSave } from '../state/alertsReducer'
import { isResolvable } from '../types'
import type { Alert } from '../types'
import { SeverityChip, StatusChip } from './Chips'
import { formatTimestamp } from './format'
import { ResolveForm } from './ResolveForm'

interface Props {
  alert: Alert
  pending?: PendingSave
  failedNote?: string
  hiddenByFilters: boolean
  formOpen: boolean
  onOpenForm: () => void
  onCloseForm: () => void
  onResolve: (note: string) => void
}

/** Render with `key={alert.id}` so form state never carries over between alerts. */
export function DetailPanel({
  alert,
  pending,
  failedNote,
  hiddenByFilters,
  formOpen,
  onOpenForm,
  onCloseForm,
  onResolve,
}: Props) {
  const saving = Boolean(pending)
  const heading = useRef<HTMLHeadingElement>(null)

  function handleSubmit(note: string) {
    // The form is about to go away; keep keyboard focus in the panel.
    heading.current?.focus()
    onResolve(note)
  }

  return (
    <>
      <h2 ref={heading} tabIndex={-1}>
        {alert.id}
      </h2>
      {hiddenByFilters && <p className="hint">This alert is hidden by the current filters.</p>}

      <dl>
        <dt>Source</dt>
        <dd>{alert.source}</dd>
        <dt>Severity</dt>
        <dd>
          <SeverityChip severity={alert.severity} />
        </dd>
        <dt>Status</dt>
        <dd>
          <StatusChip status={alert.status} />
        </dd>
        <dt>Created</dt>
        <dd>{formatTimestamp(alert.createdAt)}</dd>
      </dl>

      <h3>History</h3>
      <ol className="timeline" aria-label="History">
        {alert.history.map((entry) => (
          <li key={`${entry.state}-${entry.ts}`}>
            <StatusChip status={entry.state} />
            <time dateTime={entry.ts}>{formatTimestamp(entry.ts)}</time>
            {entry.note && <p className="note">{entry.note}</p>}
          </li>
        ))}
      </ol>

      {isResolvable(alert) &&
        (formOpen ? (
          <ResolveForm
            initialNote={pending?.note ?? failedNote ?? ''}
            saving={saving}
            onSubmit={handleSubmit}
            onCancel={onCloseForm}
          />
        ) : (
          <button type="button" className="primary" onClick={onOpenForm}>
            Resolve
          </button>
        ))}

      <p className="save-status" role="status">
        {pending?.optimistic && (
          <>
            <span className="spinner" aria-hidden="true" /> Saving…
          </>
        )}
      </p>
    </>
  )
}
