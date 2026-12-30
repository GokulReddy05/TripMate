import { useEffect, useId, useRef } from 'react'

// A form in a dialog that opens as soon as it is shown. onSubmit returns
// whether the dialog can close.
const FormDialog = ({
  title,
  description,
  error,
  isBusy,
  canSubmit = true,
  submitLabel,
  busyLabel,
  onSubmit,
  onClose,
  children,
}) => {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    dialogRef.current.showModal()
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()

    if (await onSubmit()) dialogRef.current?.close()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white p-6 shadow-xl backdrop:bg-slate-900/50"
    >
      <h2 id={titleId} className="text-xl font-bold text-slate-900">
        {title}
      </h2>

      <p className="mt-1 break-words text-sm text-slate-500">{description}</p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {children}

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
          >
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => dialogRef.current.close()}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            disabled={isBusy || !canSubmit}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {isBusy ? busyLabel : submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default FormDialog
