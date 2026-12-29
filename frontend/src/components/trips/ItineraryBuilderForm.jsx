import {
  Map,
  Plus,
  Sparkles,
} from 'lucide-react'
import ItineraryContent from './ItineraryContent'

const ItineraryBuilderForm = ({
  handleStartItinerary,
  showItinerary,
  tripDays,
  days,
  setDays,
  onImprove,
  isImproving,
}) => {
  return (
    <section className="mt-2 w-full rounded-3xl bg-white px-6 py-5 shadow-sm">
      {showItinerary ? (
        <ItineraryContent
          tripDays={tripDays}
          days={days}
          setDays={setDays}
        />
      ) : (
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="items-center">
            <div className="flex items-center gap-3">
              <Map
                size={20}
                className="text-indigo-600"
              />

              <h1 className="text-xl font-bold text-slate-900">
                Build Your Itinerary
              </h1>
            </div>

            <p className="ml-7 mt-1 text-sm text-slate-500">
              Add days, place and activities to build your
              itinerary
            </p>
          </div>

          <div className="flex items-center gap-3">

            {/* Add Day */}
            <button
              type="button"
              onClick={handleStartItinerary}
              className="mt-2 flex items-center gap-2 rounded-xl border border-indigo-500 px-3 py-2 text-sm text-indigo-600 transition hover:bg-indigo-50"
            >
              <Plus size={20} />
              <span>Add Day</span>
            </button>

            {/* Plan with AI, once it is set up */}
            {onImprove && (
              <button
                type="button"
                onClick={onImprove}
                disabled={isImproving}
                className="mt-2 flex items-center gap-2 rounded-xl border bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                <Sparkles size={15} />
                <span>Plan with AI</span>
              </button>
            )}

          </div>
        </div>
      )}
    </section>
  )
}

export default ItineraryBuilderForm