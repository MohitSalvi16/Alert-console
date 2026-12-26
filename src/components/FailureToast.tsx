interface Props {
  alertIds: string[]
  onDismiss: () => void
}

/** One toast for all failures, so repeated errors never pile up over the page. */
export function FailureToast({ alertIds, onDismiss }: Props) {
  if (alertIds.length === 0) return null

  return (
    <div className="toast" role="alert">
      <span>Could not resolve {alertIds.join(', ')}. Nothing was saved. Try again.</span>
      <button type="button" onClick={onDismiss}>
        Dismiss
      </button>
    </div>
  )
}
