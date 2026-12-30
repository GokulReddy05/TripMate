import { useEffect, useRef, useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  EllipsisVertical,
  Heart,
  MapPin,
  NotebookPen,
  Trash,
  X,
} from 'lucide-react'
import { changeMemory, removeMemory } from '../../api/memories'
import tripPreview from '../../assets/images/trip-preview.png'
import { hasPlace } from '../../utils/photos'
import { formatDate } from '../../utils/tripDates'
import ConfirmDialog from '../common/ConfirmDialog'
import FormField from '../common/FormField'
import MemoryMap from './MemoryMap'

const THUMBNAILS = 4
const round =
  'flex size-10 items-center justify-center rounded-full bg-white text-slate-700 shadow-md transition hover:text-indigo-600 disabled:opacity-40'
const menuItem =
  'flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-slate-50'

const SaveButtons = ({ isSaving, onCancel }) => (
  <div className="mt-3 flex justify-end gap-2">
    <button
      type="button"
      onClick={onCancel}
      className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white"
    >
      Cancel
    </button>
    <button
      disabled={isSaving}
      className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
    >
      {isSaving ? 'Saving...' : 'Save'}
    </button>
  </div>
)

// The note, date and place of one photo. Use its id as the key. editing is
// 'note', 'details' or null.
const MemoryDetails = ({ memory, pinned, editing, onEdit, onChanged }) => {
  const [form, setForm] = useState(memory)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const { trip, placeName } = pinned
  const [tripLongitude, tripLatitude] =
    trip.destination?.geometry?.coordinates ?? []

  async function save(changes) {
    const changed = { ...memory, ...changes }
    setIsSaving(true)
    setError('')

    try {
      await changeMemory(memory.id, changed)
      onChanged(changed)
      return true
    } catch (error) {
      setError(`Not saved. ${error.details?.[0]?.message ?? error.message}`)
      return false
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const { caption, takenOn, latitude, longitude } = form
    const changes =
      editing === 'note'
        ? { caption: caption.trim() }
        : { takenOn, latitude, longitude }

    if (await save(changes)) onEdit(null)
  }

  function handleEdit(part) {
    // Starts from what is saved, also after a cancelled change
    setForm(memory)
    setError('')
    onEdit(part)
  }

  return (
    <>
      <section className="mt-4 rounded-2xl bg-indigo-50 p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <NotebookPen size={17} className="text-indigo-600" />
            My Note
          </h3>

          {editing !== 'note' && (
            <button
              type="button"
              onClick={() => handleEdit('note')}
              className="text-sm font-semibold text-indigo-600 hover:underline"
            >
              {memory.caption ? 'Edit' : 'Write'}
            </button>
          )}
        </div>

        {editing === 'note' ? (
          <form onSubmit={handleSubmit}>
            <textarea
              rows={3}
              autoFocus
              maxLength={300}
              aria-label="My note"
              placeholder="What do you want to remember?"
              value={form.caption}
              onChange={(e) => setForm({ ...form, caption: e.target.value })}
              className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none placeholder:text-slate-400 focus:border-indigo-400"
            />
            <SaveButtons isSaving={isSaving} onCancel={() => onEdit(null)} />
          </form>
        ) : (
          <div className="mt-2 flex items-end justify-between gap-3">
            <p className="min-w-0 whitespace-pre-line break-words text-sm text-slate-700">
              {memory.caption || 'What do you want to remember?'}
            </p>

            <button
              type="button"
              disabled={isSaving}
              onClick={() => save({ isFavorite: !memory.isFavorite })}
              aria-label="Favourite"
              aria-pressed={memory.isFavorite}
              className="shrink-0 text-indigo-600 transition hover:scale-110 disabled:opacity-60"
            >
              <Heart
                size={22}
                fill={memory.isFavorite ? 'currentColor' : 'none'}
              />
            </button>
          </div>
        )}
      </section>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
        >
          {error}
        </p>
      )}

      {editing === 'details' ? (
        <form
          onSubmit={handleSubmit}
          className="mt-4 rounded-2xl bg-indigo-50 p-4"
        >
          <FormField
            label="Date"
            type="date"
            required
            value={form.takenOn}
            onChange={(e) => setForm({ ...form, takenOn: e.target.value })}
          />

          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-700">
              Click the map where you took it
            </p>

            {hasPlace(form) && (
              <button
                type="button"
                onClick={() =>
                  setForm({ ...form, latitude: null, longitude: null })
                }
                className="text-xs font-medium text-slate-500 hover:text-red-600"
              >
                Remove place
              </button>
            )}
          </div>

          <MemoryMap
            label="Choose the place of this photo"
            pins={
              hasPlace(form)
                ? [
                    {
                      key: 'place',
                      latitude: form.latitude,
                      longitude: form.longitude,
                      count: 1,
                      label: 'This photo',
                    },
                  ]
                : []
            }
            center={
              tripLatitude === undefined ? null : [tripLatitude, tripLongitude]
            }
            onPick={(place) => setForm({ ...form, ...place })}
            className="mt-2 h-56 rounded-2xl"
          />
          <SaveButtons isSaving={isSaving} onCancel={() => onEdit(null)} />
        </form>
      ) : (
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-200 pt-4 text-xs text-slate-600">
          <span className="flex items-center gap-2">
            <MapPin size={16} className="text-indigo-600" />
            {placeName}
          </span>
          <span className="flex items-center gap-2">
            <CalendarDays size={16} className="text-indigo-600" />
            Taken on {formatDate(memory.takenOn)}
          </span>
          <button
            type="button"
            onClick={() => handleEdit('details')}
            className="font-semibold text-indigo-600 hover:underline"
          >
            {hasPlace(memory) ? 'Change' : 'Add its place on the map'}
          </button>
        </div>
      )}
    </>
  )
}

// Shows one photo of a trip large, and moves between them
const MemoryDialog = ({
  pinned,
  memoryId,
  onShow,
  onChanged,
  onRemoved,
  onClose,
}) => {
  const dialogRef = useRef(null)
  const deleteRef = useRef(null)
  const [editing, setEditing] = useState(null)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const { trip, photos } = pinned
  const index = photos.findIndex(({ id }) => id === memoryId)
  const memory = photos[index]
  // The small photos change four at a time
  const first = Math.floor(index / THUMBNAILS) * THUMBNAILS
  const left = photos.length - first - THUMBNAILS

  useEffect(() => {
    dialogRef.current.showModal()
  }, [])

  function show(next) {
    if (!photos[next]) return

    setEditing(null)
    setIsMenuOpen(false)
    onShow(photos[next].id)
  }

  function handleKeyDown(e) {
    // The arrows also move the cursor in a text and the small map
    if (editing) return
    if (e.key === 'ArrowLeft') show(index - 1)
    if (e.key === 'ArrowRight') show(index + 1)
  }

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
      onKeyDown={handleKeyDown}
      // The question about deleting is inside, and closes on its own
      onClose={(e) => e.target === dialogRef.current && onClose()}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl bg-white p-4 shadow-xl backdrop:bg-slate-900/70"
    >
      <div className="flex items-center gap-3">
        <img
          src={pinned.image ?? tripPreview}
          alt=""
          className="size-12 shrink-0 rounded-full object-cover ring-2 ring-slate-100"
        />

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold text-slate-900">
            {trip.journeyName}
          </h2>
          <p className="text-xs text-slate-600">
            {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
          </p>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Photo options"
            aria-expanded={isMenuOpen}
            className="rounded-full p-2 text-slate-700 transition hover:bg-slate-100"
          >
            <EllipsisVertical size={20} />
          </button>

          {isMenuOpen && (
            <div className="absolute right-0 top-11 z-10 w-44 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false)
                  setDeleteError('')
                  deleteRef.current.showModal()
                }}
                className={`${menuItem} text-red-600`}
              >
                <Trash size={16} />
                Delete photo
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => dialogRef.current.close()}
          aria-label="Close"
          className="rounded-full p-2 text-slate-700 transition hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>

      {/* Photo */}
      <div className="relative mt-3 flex h-[45dvh] items-center justify-center overflow-hidden rounded-xl bg-slate-900">
        {memory.url ? (
          <img
            src={memory.url}
            alt={memory.caption || 'Trip photo'}
            className="h-full w-full object-contain"
          />
        ) : (
          <p className="text-sm text-white">This photo could not be opened.</p>
        )}

        <span className="absolute right-3 top-3 rounded-full bg-slate-900/70 px-3 py-1 text-xs font-semibold text-white">
          {index + 1} / {photos.length}
        </span>

        {photos.length > 1 && (
          <div className="absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => show(index - 1)}
              aria-label="Previous photo"
              className={round}
            >
              <ChevronLeft size={20} />
            </button>

            <button
              type="button"
              disabled={index === photos.length - 1}
              onClick={() => show(index + 1)}
              aria-label="Next photo"
              className={round}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </div>

      {photos.length > 1 && (
        <ul className="mt-3 grid grid-cols-5 gap-2">
          {photos.slice(first, first + THUMBNAILS).map((item, offset) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => show(first + offset)}
                aria-label={`Photo ${first + offset + 1}`}
                aria-current={item === memory}
                className={`block h-16 w-full overflow-hidden rounded-xl border-2 bg-indigo-50 ${
                  item === memory ? 'border-indigo-600' : 'border-transparent'
                }`}
              >
                {item.url && (
                  <img
                    src={item.url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                )}
              </button>
            </li>
          ))}

          {left > 0 && (
            <li>
              <button
                type="button"
                onClick={() => show(first + THUMBNAILS)}
                aria-label={`${left} more photos`}
                className="flex h-16 w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
              >
                +{left}
              </button>
            </li>
          )}
        </ul>
      )}

      <MemoryDetails
        key={memory.id}
        memory={memory}
        pinned={pinned}
        editing={editing}
        onEdit={setEditing}
        onChanged={onChanged}
      />

      <ConfirmDialog
        ref={deleteRef}
        title="Delete this photo?"
        cancelLabel="Keep It"
        error={deleteError}
        isBusy={isDeleting}
        onConfirm={handleDelete}
      >
        The photo and its note will be removed from TripMate. This can't be
        undone.
      </ConfirmDialog>
    </dialog>
  )
}

export default MemoryDialog
