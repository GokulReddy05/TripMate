import { useEffect, useId, useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { uploadDocument } from '../../api/documents'

const MAX_FILE_MB = 10
const fieldStyle =
  'mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-indigo-400'

// Opens as soon as it is shown
const UploadDialog = ({ type, trip, onAdded, onClose }) => {
  const dialogRef = useRef(null)
  const titleId = useId()
  const [file, setFile] = useState(null)
  const [name, setName] = useState(type.label)
  const [expiresOn, setExpiresOn] = useState('')
  const [error, setError] = useState('')
  const [isUploading, setIsUploading] = useState(false)

  useEffect(() => {
    dialogRef.current.showModal()
  }, [])

  function handleFile(e) {
    const chosen = e.target.files[0]
    if (!chosen) return

    const isTooLarge = chosen.size > MAX_FILE_MB * 1024 * 1024

    setFile(isTooLarge ? null : chosen)
    setError(
      isTooLarge ? `Choose a file of up to ${MAX_FILE_MB} MB.` : ''
    )
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (!file) {
      setError('Choose a file to upload.')
      return
    }

    setIsUploading(true)
    setError('')

    try {
      const document = await uploadDocument({
        file,
        type: type.value,
        name,
        tripId: type.isForEveryTrip ? null : trip.id,
        expiresOn,
      })
      onAdded(document)
      dialogRef.current?.close()
    } catch (error) {
      setError(error.details?.[0]?.message ?? error.message)
      setIsUploading(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white p-6 shadow-xl backdrop:bg-slate-900/50"
    >
      <h2 id={titleId} className="text-xl font-bold text-slate-900">
        Add {type.label}
      </h2>

      <p className="mt-1 break-words text-sm text-slate-500">
        {type.isForEveryTrip
          ? 'You will see it with every trip.'
          : `For ${trip.journeyName}.`}
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <label className="relative flex cursor-pointer flex-col items-center rounded-2xl border border-dashed border-indigo-300 bg-indigo-50/40 px-4 py-6 text-center transition focus-within:border-indigo-600 hover:bg-indigo-50">
          <Upload size={24} className="text-indigo-600" />

          <span className="mt-2 max-w-full break-words text-sm font-semibold text-slate-800">
            {file ? file.name : 'Choose a file'}
          </span>

          <span className="mt-0.5 text-xs text-slate-500">
            PDF, JPG or PNG, up to {MAX_FILE_MB} MB
          </span>

          <input
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            onChange={handleFile}
            className="sr-only"
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Name
          <input
            required
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={fieldStyle}
          />
        </label>

        {type.canExpire && (
          <label className="block text-sm font-medium text-slate-700">
            Expiry date (optional)
            <input
              type="date"
              value={expiresOn}
              onChange={(e) => setExpiresOn(e.target.value)}
              className={fieldStyle}
            />
          </label>
        )}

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
            disabled={isUploading}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {isUploading ? 'Uploading...' : 'Upload'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default UploadDialog
