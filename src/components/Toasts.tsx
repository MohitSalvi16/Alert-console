import type { Toast } from '../state/alertsReducer'

interface Props {
  toasts: Toast[]
  onDismiss: (id: string) => void
}

export const Toasts = ({ toasts, onDismiss }: Props) => (
  <div className="toasts">
    {toasts.map((toast) => (
      <div key={toast.id} className="toast" role="alert">
        <span>{toast.message}</span>
        <button type="button" onClick={() => onDismiss(toast.id)}>
          Dismiss
        </button>
      </div>
    ))}
  </div>
)
