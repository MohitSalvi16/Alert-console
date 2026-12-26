import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { isResolvable } from '../types'
import type { Alert } from '../types'
import { SeverityChip, StatusChip } from './Chips'
import { formatTimestamp } from './format'

interface Props {
  alerts: Alert[]
  selectedId: string | null
  isSaving: (id: string) => boolean
  onSelect: (id: string) => void
  onResolve: (id: string) => void
}

export function AlertTable({ alerts, selectedId, isSaving, onSelect, onResolve }: Props) {
  const body = useRef<HTMLTableSectionElement>(null)
  const [focusedId, setFocusedId] = useState<string | null>(null)

  if (alerts.length === 0) {
    return (
      <div className="empty">
        <strong>No alerts match these filters</strong>
        <p>Change a filter, or use Clear filters to see every alert.</p>
      </div>
    )
  }

  // Roving tabindex: only one row is in the Tab order, and arrow keys move between rows.
  const activeRow =
    [focusedId, selectedId]
      .map((id) => alerts.findIndex((a) => a.id === id))
      .find((index) => index >= 0) ?? 0

  function handleKeyDown(event: KeyboardEvent) {
    const last = alerts.length - 1
    const targets: Record<string, number> = {
      ArrowDown: Math.min(activeRow + 1, last),
      ArrowUp: Math.max(activeRow - 1, 0),
      Home: 0,
      End: last,
    }
    const target = targets[event.key]
    if (target === undefined) return
    event.preventDefault()
    body.current?.rows[target].querySelector<HTMLButtonElement>('.row-button')?.focus()
  }

  return (
    // Firefox puts scroll containers in the Tab order; the rows already cover keyboard access.
    <div className="table-scroll" tabIndex={-1}>
      <table>
        <caption className="sr-only">
          Alerts, newest first. Use the up and down arrow keys to move between rows.
        </caption>
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">Source</th>
            <th scope="col">Severity</th>
            <th scope="col">Status</th>
            <th scope="col">Created</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody ref={body} onKeyDown={handleKeyDown}>
          {alerts.map((alert, index) => {
            const selected = alert.id === selectedId
            const tabIndex = index === activeRow ? 0 : -1
            return (
              <tr
                key={alert.id}
                className={selected ? 'selected' : undefined}
                onClick={() => onSelect(alert.id)}
                onFocus={() => setFocusedId(alert.id)}
              >
                <td>
                  {/* Keyboard access to the row; its click bubbles up to the <tr>. */}
                  <button
                    type="button"
                    className="row-button"
                    aria-pressed={selected}
                    tabIndex={tabIndex}
                  >
                    {alert.id}
                  </button>
                </td>
                <td>{alert.source}</td>
                <td>
                  <SeverityChip severity={alert.severity} />
                </td>
                <td>
                  <StatusChip status={alert.status} />
                </td>
                <td>
                  <time dateTime={alert.createdAt}>{formatTimestamp(alert.createdAt)}</time>
                </td>
                <td>
                  {isResolvable(alert) && (
                    <button
                      type="button"
                      className="row-resolve"
                      aria-label={`Resolve ${alert.id}`}
                      tabIndex={tabIndex}
                      disabled={isSaving(alert.id)}
                      onClick={(event) => {
                        event.stopPropagation()
                        onResolve(alert.id)
                      }}
                    >
                      Resolve
                    </button>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
