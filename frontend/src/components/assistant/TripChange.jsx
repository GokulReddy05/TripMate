import { CalendarDays, CircleCheck, Undo2 } from 'lucide-react'
import { Link } from 'react-router-dom'

// Shown under the answer that changed a trip
const TripChange = ({ trip, isUndone, isBusy, error, onUndo }) => {
  return (
    <div className="ml-12 max-w-[85%] rounded-2xl border border-indigo-200 bg-indigo-50/40 px-4 py-3 sm:max-w-[70%]">
      <p
        role="status"
        className="flex items-center gap-2 text-sm font-semibold text-slate-900"
      >
        <CircleCheck size={16} className="shrink-0 text-indigo-600" />
        <span className="min-w-0 break-words">
          {isUndone
            ? `${trip.journeyName} is back to how it was.`
            : `${trip.journeyName} is updated.`}
        </span>
      </p>

      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {error}
        </p>
      )}

      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-indigo-600">
        <Link
          to={`/itinerary?trip=${trip.id}`}
          className="flex items-center gap-1.5 hover:text-indigo-700"
        >
          <CalendarDays size={15} />
          View Itinerary
        </Link>

        {!isUndone && (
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
      </div>
    </div>
  )
}

export default TripChange
