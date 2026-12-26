import { isResolvable } from '../types'
import type { Alert } from '../types'

export interface PendingSave {
  note: string
  ts: string
  /** Show the alert as RESOLVED before the save has settled. */
  optimistic: boolean
}

export interface Toast {
  id: string
  alertId: string
  message: string
}

export interface AlertsState {
  /** Confirmed data only. In-flight saves live in `pending`. */
  alerts: Alert[]
  pending: Record<string, PendingSave>
  /** Notes whose save failed, kept so the user does not have to retype them. */
  failedNotes: Record<string, string>
  toasts: Toast[]
  /** Read out by screen readers; not shown on screen. */
  announcement: string
}

export type AlertsAction =
  | { type: 'saveStarted'; id: string; save: PendingSave }
  | { type: 'saveSucceeded'; id: string }
  | { type: 'saveFailed'; id: string }
  | { type: 'toastDismissed'; toastId: string }

export const createInitialState = (alerts: Alert[]): AlertsState => ({
  alerts,
  pending: {},
  failedNotes: {},
  toasts: [],
  announcement: '',
})

function omit<T>(record: Record<string, T>, key: string) {
  const { [key]: _removed, ...rest } = record
  return rest
}

const applyResolve = (alert: Alert, { note, ts }: PendingSave): Alert => ({
  ...alert,
  status: 'RESOLVED',
  history: [...alert.history, { state: 'RESOLVED', ts, note }],
})

export function alertsReducer(state: AlertsState, action: AlertsAction): AlertsState {
  switch (action.type) {
    case 'saveStarted': {
      const alert = state.alerts.find((a) => a.id === action.id)
      if (!alert || !isResolvable(alert) || state.pending[action.id]) return state
      return {
        ...state,
        pending: { ...state.pending, [action.id]: action.save },
        failedNotes: omit(state.failedNotes, action.id),
        // A retry makes the earlier error out of date.
        toasts: state.toasts.filter((t) => t.alertId !== action.id),
      }
    }
    case 'saveSucceeded': {
      const save = state.pending[action.id]
      if (!save) return state
      return {
        ...state,
        alerts: state.alerts.map((a) => (a.id === action.id ? applyResolve(a, save) : a)),
        pending: omit(state.pending, action.id),
        announcement: `${action.id} resolved`,
      }
    }
    case 'saveFailed': {
      const save = state.pending[action.id]
      if (!save) return state
      return {
        ...state,
        // Dropping the pending entry is the whole rollback: `alerts` never changed.
        pending: omit(state.pending, action.id),
        failedNotes: { ...state.failedNotes, [action.id]: save.note },
        toasts: [
          ...state.toasts,
          {
            id: `${action.id}-${save.ts}`,
            alertId: action.id,
            message: `Could not resolve ${action.id}. The change was not saved. Try again.`,
          },
        ],
      }
    }
    case 'toastDismissed':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.toastId) }
  }
}

/** What the UI shows: confirmed alerts with optimistic saves layered on top. */
export function selectVisibleAlerts({ alerts, pending }: Pick<AlertsState, 'alerts' | 'pending'>) {
  return alerts.map((a) => (pending[a.id]?.optimistic ? applyResolve(a, pending[a.id]) : a))
}
