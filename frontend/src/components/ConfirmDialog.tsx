export interface ConfirmDialogProps {
  title: string
  message: string
  confirmLabel: string
  cancelLabel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel = 'Go back',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <div
      className="fixed inset-0 z-20 grid place-items-center bg-[rgb(25_38_29_/_48%)] p-5"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !busy) onCancel()
      }}
      tabIndex={-1}
    >
      <div className="w-full max-w-[460px] rounded-2xl border border-line bg-white p-7 shadow-[0_24px_70px_rgb(0_0_0_/_20%)]">
        <p className="eyebrow">Please confirm</p>
        <h2 id="confirm-title" className="m-0 font-serif text-[1.8rem] font-normal text-ink">{title}</h2>
        <p id="confirm-message" className="text-[0.9rem] leading-relaxed text-muted">{message}</p>
        <div className="mt-[22px] flex justify-end gap-2.5">
          <button
            className="button button-secondary"
            autoFocus
            disabled={busy}
            onClick={onCancel}
            type="button"
          >
            {cancelLabel}
          </button>
          <button
            className="button button-danger"
            disabled={busy}
            onClick={onConfirm}
            type="button"
          >
            {busy ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
