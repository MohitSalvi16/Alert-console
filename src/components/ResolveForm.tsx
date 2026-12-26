import { useState } from 'react'
import type { FormEvent } from 'react'

interface Props {
  initialNote: string
  saving: boolean
  onSubmit: (note: string) => void
  onCancel: () => void
}

export function ResolveForm({ initialNote, saving, onSubmit, onCancel }: Props) {
  const [note, setNote] = useState(initialNote)
  const [error, setError] = useState('')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    const trimmed = note.trim()
    if (!trimmed) {
      setError('Enter a note before resolving. Spaces alone do not count.')
      return
    }
    onSubmit(trimmed)
  }

  return (
    <form className="resolve-form" onSubmit={handleSubmit} aria-busy={saving} noValidate>
      <label htmlFor="resolve-note">Resolution note (required)</label>
      <textarea
        id="resolve-note"
        rows={3}
        required
        value={note}
        readOnly={saving}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'resolve-note-error' : undefined}
        onChange={(e) => {
          setNote(e.target.value)
          setError('')
        }}
      />
      {error && (
        <p id="resolve-note-error" className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="primary" disabled={saving}>
          {saving && <span className="spinner" aria-hidden="true" />}
          {saving ? 'Saving…' : 'Save resolution'}
        </button>
        <button type="button" disabled={saving} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
