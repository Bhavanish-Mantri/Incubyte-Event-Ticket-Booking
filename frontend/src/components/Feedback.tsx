interface FeedbackProps {
  label: string
}

export function LoadingState({ label }: FeedbackProps) {
  return (
    <div className="feedback-card" role="status" aria-live="polite">
      <span className="loading-mark" aria-hidden="true" />
      <p>{label}</p>
    </div>
  )
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  return (
    <div className="feedback-card feedback-error" role="alert">
      <p>{message}</p>
      {onRetry && (
        <button className="button button-secondary" onClick={onRetry} type="button">
          Try again
        </button>
      )}
    </div>
  )
}

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <div className="feedback-card empty-state">
      <span className="empty-icon" aria-hidden="true">
        ◇
      </span>
      <h2>{title}</h2>
      <p>{message}</p>
    </div>
  )
}
