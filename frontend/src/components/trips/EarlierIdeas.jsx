import { formatDate } from '../../utils/tripDates'

function countIdeas(itinerary) {
  return itinerary.days.reduce((total, day) => total + day.activities.length, 0)
}

// AI answers from before that fit this trip, to add again
const EarlierIdeas = ({ itineraries, onAdd, isDisabled }) => {
  return (
    <div className="mt-4 w-full border-t border-indigo-100 pt-3">
      <h2 className="text-xs font-semibold text-slate-700">Earlier ideas</h2>

      <ul className="mt-1 max-h-36 overflow-y-auto">
        {itineraries.map((itinerary) => (
          <li
            key={itinerary.id}
            className="flex items-center justify-between gap-3 py-1.5 text-xs text-slate-600"
          >
            <span className="min-w-0 break-words">
              {countIdeas(itinerary)}{' '}
              {countIdeas(itinerary) === 1 ? 'idea' : 'ideas'} for{' '}
              {itinerary.destination.name},{' '}
              {formatDate(itinerary.createdAt.slice(0, 10))}
            </span>

            <button
              type="button"
              onClick={() => onAdd(itinerary)}
              disabled={isDisabled}
              className="shrink-0 font-semibold text-indigo-600 disabled:opacity-60"
            >
              Add
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default EarlierIdeas
