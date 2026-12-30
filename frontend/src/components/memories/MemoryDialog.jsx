import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, MapPin, Trash, X } from 'lucide-react'
import { changeMemory, removeMemory } from '../../api/memories'
import { hasPlace } from '../../utils/photos'
import ConfirmDialog from '../common/ConfirmDialog'
import FormField from '../common/FormField'
import MemoryMap from './MemoryMap'

const iconButton =
  'flex size-10 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm transition hover:bg-white disabled:opacity-40'

// The details of one photo. Use the photo's id as the key.
const MemoryDetails = ({ memory, trip, onChanged, onDelete }) => {
  const [form, setForm] = useState(memory)
  const [status, setStatus] = useState({})
  const [isMapOpen, setIsMapOpen] = useState(false)
  const { latitude, longitude } = form
  const isChanged = ['caption', 'takenOn', 'latitude', 'longitude'].some(
    (field) => form[field] !== memory[field]
  )

  const change = (fields) => {
    setForm({ ...form, ...fields })
    setStatus({})
  }

  async function handleSave(e) {
    e.preventDefault()
    setStatus({ isSaving: true })

    try {
      const changed = { ...form, caption: form.caption.trim() }
      await changeMemory(memory.id, changed)
      setForm(changed)
      onChanged(changed)
      setStatus({ text: 'Saved' })
    } catch (error) {
      setStatus({
        error: `Not saved. ${error.details?.[0]?.message ?? error.message}`,
      })
    }
  }

  const [tripLongitude, tripLatitude] =
    trip?.destination.geometry?.coordinates ?? []

  return (
    <form
      onSubmit={handleSave}
      className="flex flex-col gap-4 p-6 lg:w-80 lg:shrink-0 lg:overflow-y-auto"
    >
      <h2 className="break-words pr-10 text-xl font-bold text-slate-900">
        {trip?.journeyName ?? 'Photo'}
      </h2>

      <label className="block text-sm font-medium text-slate-700">
        Caption
        <textarea
          rows={3}
          maxLength={300}
          placeholder="What do you want to remember?"
          value={form.caption}
          onChange={(e) => change({ caption: e.target.value })}
          className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none placeholder:text-slate-400 focus:border-indigo-400"
        />
      </label>

      <FormField
        label="Date"
        type="date"
        required
        value={form.takenOn}
        onChange={(e) => change({ takenOn: e.target.value })}
      />

      <div>
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setIsMapOpen(!isMapOpen)}
            aria-expanded={isMapOpen}
            className="flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline"
          >
            <MapPin size={16} />
            {hasPlace(form) ? 'Change place' : 'Put it on the map'}
          </button>

          {hasPlace(form) && (
            <button
              type="button"
              onClick={() => change({ latitude: null, longitude: null })}
              className="text-xs font-medium text-slate-500 hover:text-red-600"
            >
              Remove place
            </button>
          )}
        </div>

        {isMapOpen && (
          <>
            <MemoryMap
              label="Choose the place of this photo"
              pins={
                hasPlace(form)
                  ? [{ key: 'place', latitude, longitude, count: 1, label: 'This photo' }]
                  : []
              }
              center={
                tripLatitude === undefined ? null : [tripLatitude, tripLongitude]
              }
              onPick={change}
              className="mt-2 h-48 rounded-2xl"
            />
            <p className="mt-1 text-xs text-slate-500">
              Click the map where you took it.
            </p>
          </>
        )}
      </div>

      {status.error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
        >
          {status.error}
        </p>
      )}

      <div className="mt-auto flex gap-3">
        <button
          type="button"
          onClick={onDelete}
          aria-label="Delete this photo"
          className="rounded-xl border border-slate-200 px-3 py-2.5 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
        >
          <Trash size={18} />
        </button>

        <button
          disabled={!isChanged || status.isSaving}
          className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
        >
          {status.isSaving ? 'Saving...' : (status.text ?? 'Save')}
        </button>
      </div>
    </form>
  )
}

// Shows one of the memories large, and moves between them
const MemoryDialog = ({
  memories,
  memoryId,
  trips,
  onShow,
  onChanged,
  onRemoved,
  onClose,
}) => {
  const dialogRef = useRef(null)
  const deleteRef = useRef(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const index = memories.findIndex(({ id }) => id === memoryId)
  const memory = memories[index]
  const trip = trips.find(({ id }) => id === memory.tripId)

  useEffect(() => {
    dialogRef.current.showModal()
  }, [])

  async function handleDelete() {
    setIsDeleting(true)
    setDeleteError('')

    try {
      await removeMemory(memory.id)
      deleteRef.current?.close()
      onRemoved(memory.id)
    } catch (error) {
      setDeleteError(`Not deleted. ${error.message}`)
      setIsDeleting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Photo"
      // The question about deleting is inside, and closes on its own
      onClose={(e) => e.target === dialogRef.current && onClose()}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-6xl overflow-y-auto rounded-3xl bg-white shadow-xl backdrop:bg-slate-900/70 lg:h-[calc(100dvh-4rem)] lg:overflow-hidden"
    >
      <div className="relative flex flex-col lg:h-full lg:flex-row">
        <div className="relative flex min-h-60 items-center justify-center bg-slate-900 lg:min-w-0 lg:flex-1">
          {memory.url ? (
            <img
              src={memory.url}
              alt={memory.caption || 'Trip photo'}
              width={memory.width}
              height={memory.height}
              className="h-auto max-h-[60dvh] w-auto max-w-full object-contain lg:max-h-full"
            />
          ) : (
            <p className="text-sm text-white">This photo could not be opened.</p>
          )}

          {memories.length > 1 && (
            <div className="absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => onShow(memories[index - 1].id)}
                aria-label="Previous photo"
                className={iconButton}
              >
                <ChevronLeft size={20} />
              </button>

              <button
                type="button"
                disabled={index === memories.length - 1}
                onClick={() => onShow(memories[index + 1].id)}
                aria-label="Next photo"
                className={iconButton}
              >
                <ChevronRight size={20} />
              </button>
            </div>
          )}
        </div>

        <MemoryDetails
          key={memory.id}
          memory={memory}
          trip={trip}
          onChanged={onChanged}
          onDelete={() => {
            setDeleteError('')
            deleteRef.current.showModal()
          }}
        />

        <button
          type="button"
          onClick={() => dialogRef.current.close()}
          aria-label="Close"
          className={`absolute right-3 top-3 ${iconButton}`}
        >
          <X size={20} />
        </button>
      </div>

      <ConfirmDialog
        ref={deleteRef}
        title="Delete this photo?"
        cancelLabel="Keep It"
        error={deleteError}
        isBusy={isDeleting}
        onConfirm={handleDelete}
      >
        The photo and its caption will be removed from TripMate. This can't be
        undone.
      </ConfirmDialog>
    </dialog>
  )
}

export default MemoryDialog
