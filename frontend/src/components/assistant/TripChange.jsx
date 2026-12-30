import { CalendarDays, CircleCheck, Trash, Undo2 } from 'lucide-react'
import { Link } from 'react-router-dom'

const messages = {
  updated: (name) => `${name} is updated.`,
  created: (name) => `${name} is in your trips.`,
  delete: (name) => `Delete ${name}?`,
  undone: (name) => `${name} is back to how it was.`,
  removed: (name) => `${name} is removed.`,
}

// Shown under the answer that changed a trip, or asked to delete one
const TripChange = ({ kind, trip, isBusy, error, onUndo, onDelete }) => {
  const isGone = kind === 'removed'
  const canUndo = kind === 'updated' || kind === 'created'

  return (
    <div className="ml-12 max-w-[85%] rounded-2xl border border-indigo-200 bg-indigo-50/40 px-4 py-3 sm:max-w-[70%]">
      <p
        role="status"
        className="flex items-center gap-2 text-sm font-semibold text-slate-900"
      >
        {kind === 'delete' ? (
          <Trash size={16} className="shrink-0 text-red-600" />
        ) : (
          <CircleCheck size={16} className="shrink-0 text-indigo-600" />
        )}
        <span className="min-w-0 break-words">
          {messages[kind](trip.journeyName)}
        </span>
      </p>

      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {error}
        </p>
      )}

      {!isGone && (
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-indigo-600">
          <Link
            to={`/itinerary?trip=${trip.id}`}
            className="flex items-center gap-1.5 hover:text-indigo-700"
          >
            <CalendarDays size={15} />
            View Itinerary
          </Link>

          {canUndo && (
            <button
              type="button"
              onClick={onUndo}
              disabled={isBusy}
              className="flex items-center gap-1.5 hover:text-indigo-700 disabled:opacity-60"
            >
              <Undo2 size={15} />
              {isBusy ? 'Undoing...' : 'Undo'}
            </button>
          )}

          {kind === 'delete' && (
            <button
              type="button"
              onClick={onDelete}
              className="flex items-center gap-1.5 text-red-600 hover:text-red-700"
            >
              <Trash size={15} />
              Delete Trip
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default TripChange
