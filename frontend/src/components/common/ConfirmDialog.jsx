import { useId } from 'react'
import { Trash } from 'lucide-react'

// Open it with ref.current.showModal()
const ConfirmDialog = ({
  ref,
  title,
  cancelLabel,
  error,
  isBusy,
  onConfirm,
  children,
}) => {
  const titleId = useId()

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-white p-6 text-center shadow-xl backdrop:bg-slate-900/50"
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <Trash size={24} />
      </div>

      <h2 id={titleId} className="mt-4 text-xl font-bold text-slate-900">
        {title}
      </h2>

      <p className="mt-2 break-words text-sm text-slate-500">{children}</p>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
        >
          {error}
        </p>
      )}

      <form method="dialog" className="mt-6 grid grid-cols-2 gap-3">
        <button className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
          {cancelLabel}
        </button>

        <button
          type="button"
          onClick={onConfirm}
          disabled={isBusy}
          className="disabled:opacity-60 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
        >
          {isBusy ? 'Deleting...' : 'Delete'}
        </button>
      </form>
    </dialog>
  )
}

export default ConfirmDialog
