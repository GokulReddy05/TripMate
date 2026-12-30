import { useEffect, useRef } from 'react'
import { Heart, ImageOff, Lock, X } from 'lucide-react'
import { groupByDay } from '../../utils/photos'
import { formatDate } from '../../utils/tripDates'

// All photos of one trip, day by day
const AllPhotosDialog = ({ pinned, onOpenPhoto, onClose }) => {
  const dialogRef = useRef(null)

  useEffect(() => {
    dialogRef.current.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-label={`Photos of ${pinned.trip.journeyName}`}
      onClose={onClose}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded-3xl bg-white p-6 shadow-xl backdrop:bg-slate-900/70"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words text-xl font-bold text-slate-900">
            {pinned.trip.journeyName}
          </h2>
          <p className="text-sm text-slate-500">{pinned.placeName}</p>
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

      {groupByDay(pinned.photos).map((day) => (
        <section key={day.key} className="mt-5">
          <h3 className="text-sm font-bold text-slate-900">
            {formatDate(day.date)}
          </h3>

          <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {day.memories.map((memory) => (
              <li key={memory.id}>
                <button
                  type="button"
                  onClick={() => onOpenPhoto(memory.id)}
                  aria-label={`Open photo${memory.caption ? `: ${memory.caption}` : ''}`}
                  className="block w-full text-left"
                >
                  <span className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-indigo-50">
                    {memory.url ? (
                      <img
                        src={memory.url}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition hover:scale-105"
                      />
                    ) : (
                      <ImageOff size={28} className="text-indigo-600" />
                    )}

                    {memory.isFavorite && (
                      <Heart
                        size={20}
                        fill="currentColor"
                        className="absolute bottom-2 right-2 text-indigo-600 drop-shadow-[0_0_2px_#fff]"
                      />
                    )}
                  </span>

                  {memory.caption && (
                    <span className="mt-1.5 line-clamp-2 break-words text-sm text-slate-600">
                      {memory.caption}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="mt-6 flex items-start justify-center gap-2 text-xs text-slate-500">
        <Lock size={14} className="mt-px shrink-0 text-indigo-600" />
        Only your account can open these photos. They are never sent to the AI.
      </p>
    </dialog>
  )
}

export default AllPhotosDialog
