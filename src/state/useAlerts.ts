import { useMemo, useReducer, useRef } from 'react'
import { generateAlerts } from '../data/mockAlerts'
import type { SaveFn } from '../data/mockSave'
import { alertsReducer, createInitialState, selectVisibleAlerts } from './alertsReducer'
import { sortNewestFirst } from './filterAlerts'

const UNSTABLE_FAILURE_RATE = 0.2

export function useAlerts(save: SaveFn) {
  const [state, dispatch] = useReducer(alertsReducer, undefined, () =>
    createInitialState(sortNewestFirst(generateAlerts())),
  )
  // Updates synchronously, so two submits in the same tick cannot both call save.
  const inFlight = useRef(new Set<string>())

  const { alerts: confirmed, pending } = state
  const alerts = useMemo(
    () => selectVisibleAlerts({ alerts: confirmed, pending }),
    [confirmed, pending],
  )

  async function resolveAlert(id: string, note: string, unstable: boolean) {
    if (inFlight.current.has(id)) return
    inFlight.current.add(id)
    dispatch({
      type: 'saveStarted',
      id,
      save: { note, ts: new Date().toISOString(), optimistic: unstable },
    })
    try {
      await save(id, note, unstable ? UNSTABLE_FAILURE_RATE : 0)
      dispatch({ type: 'saveSucceeded', id })
    } catch {
      dispatch({ type: 'saveFailed', id })
    } finally {
      inFlight.current.delete(id)
    }
  }

  return {
    alerts,
    pending,
    failedNotes: state.failedNotes,
    toasts: state.toasts,
    announcement: state.announcement,
    resolveAlert,
    dismissToast: (toastId: string) => dispatch({ type: 'toastDismissed', toastId }),
  }
}
