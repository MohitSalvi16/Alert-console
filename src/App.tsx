import { useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { AlertTable } from './components/AlertTable'
import { DetailPanel } from './components/DetailPanel'
import { FailureToast } from './components/FailureToast'
import { FilterBar } from './components/FilterBar'
import { mockSave } from './data/mockSave'
import type { SaveFn } from './data/mockSave'
import { filterAlerts } from './state/filterAlerts'
import { useAlerts } from './state/useAlerts'
import { NO_FILTERS } from './types'

export default function App({ save = mockSave }: { save?: SaveFn }) {
  const { alerts, pending, failedNotes, failedIds, announcement, resolveAlert, dismissToast } =
    useAlerts(save)
  const [filters, setFilters] = useState(NO_FILTERS)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [formId, setFormId] = useState<string | null>(null)
  const [unstable, setUnstable] = useState(false)
  const panel = useRef<HTMLElement>(null)

  const visible = useMemo(() => filterAlerts(alerts, filters), [alerts, filters])
  // Looked up from the full list by id, so table and panel always show the same record.
  const selected = alerts.find((a) => a.id === selectedId)

  function selectAlert(id: string) {
    flushSync(() => {
      setSelectedId(id)
      // Reopen the form if this alert's save is running or has failed.
      if (id !== selectedId) setFormId(pending[id] || id in failedNotes ? id : null)
    })
    // On narrow screens the panel sits below the table, so bring it into view.
    if (window.matchMedia('(max-width: 960px)').matches) panel.current?.scrollIntoView()
  }

  function openResolveForm(id: string) {
    // Render first, so the note field exists and can take focus.
    flushSync(() => {
      setSelectedId(id)
      setFormId(id)
    })
    document.getElementById('resolve-note')?.focus()
  }

  return (
    <div className="app">
      <header>
        <h1>Alert Console</h1>
        <label className="toggle">
          <input
            type="checkbox"
            checked={unstable}
            onChange={(e) => setUnstable(e.target.checked)}
          />
          Stretch goal: optimistic saves, 20% fail
        </label>
      </header>

      <FilterBar
        filters={filters}
        shown={visible.length}
        total={alerts.length}
        onChange={setFilters}
      />

      <div className="layout">
        <main>
          <AlertTable
            alerts={visible}
            selectedId={selectedId}
            isSaving={(id) => id in pending}
            onSelect={selectAlert}
            onResolve={openResolveForm}
          />
        </main>
        <aside ref={panel} aria-label="Alert details">
          {selected ? (
            <DetailPanel
              key={selected.id}
              alert={selected}
              pending={pending[selected.id]}
              failedNote={failedNotes[selected.id]}
              hiddenByFilters={!visible.includes(selected)}
              formOpen={formId === selected.id}
              onOpenForm={() => openResolveForm(selected.id)}
              onCloseForm={() => setFormId(null)}
              onResolve={(note) => resolveAlert(selected.id, note, unstable)}
            />
          ) : (
            <p className="hint">Select an alert to see its details and history.</p>
          )}
        </aside>
      </div>

      <p className="sr-only" role="status">
        {announcement}
      </p>
      <FailureToast alertIds={failedIds} onDismiss={dismissToast} />
    </div>
  )
}
