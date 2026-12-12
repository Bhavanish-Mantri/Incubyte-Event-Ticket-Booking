interface FeedbackProps {
  label: string
}

export function LoadingState({ label }: FeedbackProps) {
  return (
    <div
      className="flex min-h-[140px] items-center justify-center gap-[13px] rounded-[14px] border border-line bg-white p-7 text-center text-muted"
      role="status"
      aria-live="polite"
    >
      <span
        className="size-[17px] animate-[spin_750ms_linear_infinite] rounded-full border-2 border-[#d7e2d7] border-t-gather"
        aria-hidden="true"
      />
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
    <div
      className="flex min-h-28 flex-col items-center justify-center gap-[13px] rounded-[14px] border border-line bg-white p-7 text-center text-[#8f4637]"
      role="alert"
    >
      <p className="max-w-[580px]">{message}</p>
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
    <div className="flex min-h-[230px] flex-col items-center justify-center gap-3 rounded-[14px] border border-line bg-white p-7 text-center text-muted">
      <span className="grid size-[42px] place-items-center rounded-full bg-mint text-2xl text-gather" aria-hidden="true">
        ◇
      </span>
      <h2 className="m-0 font-serif text-[1.65rem] font-normal text-ink">{title}</h2>
      <p>{message}</p>
    </div>
  )
}
