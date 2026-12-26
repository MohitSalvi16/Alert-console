import { describe, expect, it } from 'vitest'
import type { Alert } from '../types'
import { alertsReducer, createInitialState, selectVisibleAlerts } from './alertsReducer'
import type { AlertsAction, AlertsState } from './alertsReducer'

const ts = '2026-08-18T07:00:00Z'
const alert = (id: string, status: Alert['status'] = 'OPEN'): Alert => ({
  id,
  source: 'auth-svc',
  severity: 'HIGH',
  status,
  createdAt: '2026-08-18T06:00:00Z',
  history: [{ state: status, ts: '2026-08-18T06:00:00Z' }],
})
const start = (id: string, optimistic = false): AlertsAction => ({
  type: 'saveStarted',
  id,
  save: { note: 'fixed', ts, optimistic },
})
const run = (state: AlertsState, ...actions: AlertsAction[]) => actions.reduce(alertsReducer, state)

describe('alertsReducer', () => {
  const initial = createInitialState([alert('A'), alert('B'), alert('C', 'AUTO_CLOSED')])

  it('ignores saves for unknown, closed, or already saving alerts', () => {
    expect(run(initial, start('missing'))).toBe(initial)
    expect(run(initial, start('C'))).toBe(initial)
    const saving = run(initial, start('A'))
    expect(run(saving, start('A'))).toBe(saving)
  })

  it('resolves only the saved alert and records the note', () => {
    const state = run(initial, start('A'), start('B'), { type: 'saveSucceeded', id: 'A' })
    expect(state.alerts[0].status).toBe('RESOLVED')
    expect(state.alerts[0].history.at(-1)).toEqual({ state: 'RESOLVED', ts, note: 'fixed' })
    expect(state.alerts[1]).toBe(initial.alerts[1])
    expect(Object.keys(state.pending)).toEqual(['B'])
  })

  it('shows an optimistic save early without changing confirmed data', () => {
    const optimistic = run(initial, start('A', true))
    expect(selectVisibleAlerts(optimistic)[0].status).toBe('RESOLVED')
    expect(optimistic.alerts).toBe(initial.alerts)
    expect(selectVisibleAlerts(run(initial, start('A')))[0].status).toBe('OPEN')
  })

  it('rolls back on failure, keeping the note, and clears the error on retry', () => {
    const failed = run(initial, start('A', true), { type: 'saveFailed', id: 'A' })
    expect(selectVisibleAlerts(failed)).toEqual(initial.alerts)
    expect(failed.failedNotes).toEqual({ A: 'fixed' })
    expect(failed.failedIds).toEqual(['A'])

    const retried = run(failed, start('A', true))
    expect(retried.failedNotes).toEqual({})
    expect(retried.failedIds).toEqual([])
  })
})
