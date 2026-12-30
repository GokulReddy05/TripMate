import { useState } from 'react'
import { Images } from 'lucide-react'
import { uploadMemory } from '../../api/memories'
import { preparePhoto } from '../../utils/photos'
import FormDialog from '../common/FormDialog'

const MAX_AT_ONCE = 30

const AddPhotosDialog = ({ trips, startTripId, onAdded, onClose }) => {
  const [tripId, setTripId] = useState(startTripId)
  const [files, setFiles] = useState([])
  const [error, setError] = useState('')
  // How many are done, or null when nothing is being added
  const [done, setDone] = useState(null)

  function handleFiles(e) {
    const chosen = [...e.target.files]
    // So that the same photos can be chosen again
    e.target.value = ''
    if (chosen.length === 0) return

    setFiles(chosen.slice(0, MAX_AT_ONCE))
    setError(
      chosen.length > MAX_AT_ONCE
        ? `Only the first ${MAX_AT_ONCE} photos were chosen. Add the rest after these.`
        : ''
    )
  }

  async function handleSubmit() {
    if (files.length === 0) {
      setError('Choose some photos first.')
      return false
    }

    const trip = trips.find(({ id }) => id === tripId)
    const failed = []
    let problem = ''

    setError('')

    // One at a time, which is easier on phones and slow connections
    for (const [index, file] of files.entries()) {
      setDone(index)

      try {
        onAdded(await uploadMemory(tripId, await preparePhoto(file, trip)))
      } catch (error) {
        failed.push(file)
        problem = error.details?.[0]?.message ?? error.message
      }
    }

    setDone(null)
    // Only the ones that failed are left to try again
    setFiles(failed)

    if (failed.length === 0) return true

    setError(
      `${failed.length} of ${files.length} not added: ${failed
        .slice(0, 3)
        .map(({ name }) => name)
        .join(', ')}${failed.length > 3 ? '...' : ''}. ${problem}`
    )
    return false
  }

  return (
    <FormDialog
      title="Add Photos"
      description="A smaller copy is saved for your account only, so keep your originals."
      error={error}
      isBusy={done !== null}
      submitLabel="Add"
      busyLabel={`Adding ${(done ?? 0) + 1} of ${files.length}`}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <label className="block text-sm font-medium text-slate-700">
        Trip
        <select
          value={tripId}
          disabled={done !== null}
          onChange={(e) => setTripId(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-400"
        >
          {trips.map(({ id, journeyName }) => (
            <option key={id} value={id}>
              {journeyName}
            </option>
          ))}
        </select>
      </label>

      <label className="relative flex cursor-pointer flex-col items-center rounded-2xl border border-dashed border-indigo-300 bg-indigo-50/40 px-4 py-6 text-center transition focus-within:border-indigo-600 hover:bg-indigo-50">
        <Images size={24} className="text-indigo-600" />

        <span className="mt-2 max-w-full break-words text-sm font-semibold text-slate-800">
          {files.length === 0
            ? 'Choose photos'
            : `${files.length} photo${files.length === 1 ? '' : 's'} chosen`}
        </span>

        <span className="mt-0.5 text-xs text-slate-500">
          Up to {MAX_AT_ONCE} at a time
        </span>

        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          disabled={done !== null}
          onChange={handleFiles}
          className="sr-only"
        />
      </label>

      <p className="text-xs text-slate-500">
        The date and place come from the photo when it has them. You can change
        both afterwards.
      </p>
    </FormDialog>
  )
}

export default AddPhotosDialog
