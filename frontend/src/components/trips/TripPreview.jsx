import {
  Calendar,
  Check,
  Eye,
  MapPin,
  Sparkles,
  User,
  Users,
} from 'lucide-react'
import tripPreview from '../../assets/images/trip-preview.png'
import { formatDate } from '../../utils/tripDates'
import { formatDestination, getTripStats } from '../../utils/tripInfo'
import EarlierIdeas from './EarlierIdeas'

const TripPreview = ({
  journeyName,
  travelType,
  selectedDestination,
  startDate,
  endDate,
  tripDays,
  cover,
  days,
  isSaved,
  isSaving,
  acceptHint,
  onAccept,
  wishes,
  setWishes,
  onImprove,
  isImproving,
  earlierIdeas,
  onAddEarlier,
}) => {
  const stats = getTripStats(days)

  return (
    <section className="w-full rounded-3xl bg-white px-6 py-5 shadow-sm">
      {/* Header Of Preview */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">
          Trip Preview
        </h1>

        <Eye
          size={20}
          className="text-indigo-600"
        />
      </div>

      {/* Image Area */}
      <div className="mt-4 h-48 w-full overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-100">
        {cover ? (
          <img
            src={cover}
            alt="Trip cover"
            className="h-full w-full object-cover"
          />
        ) : (
          <img
            src={tripPreview}
            alt="Trip preview placeholder"
            className="h-full w-full object-cover"
          />
        )}
      </div>

      {/* Description Before Data */}
      {journeyName ? (
        <h2 className='caveat mt-3 text-xl font-semibold'>
            {journeyName}
        </h2>
       ) : (
            <div className="mt-4 text-center">
        <h2 className="text-xl font-bold text-slate-900">
          Your Journey starts here!
        </h2>

        <p className="mx-auto mt-1 max-w-xs text-sm text-slate-400">
          Add a destination and trip details to see your preview
        </p>
      </div>
      )}

      {/* Destination */}
      <div className="mt-4 flex items-center gap-2">
        <MapPin
          size={17}
          className="shrink-0 text-indigo-600"
        />

        <p className="text-sm font-medium text-slate-700">
          {selectedDestination
            ? formatDestination(selectedDestination)
            : 'No Destination'}
        </p>
      </div>

      {/* Information Box */}
      <div className="mt-4 w-full rounded-2xl border border-slate-200 px-5 py-4">
        {/* Left Side Info */}
        <div className="flex flex-col gap-3">
          {/* Travel Type */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users
                size={16}
                className="text-indigo-600"
              />

              <p className="text-sm text-slate-500">
                Travel Type
              </p>
            </div>

            <p className="text-sm font-medium text-slate-700">
              {travelType}
            </p>
          </div>

          {/* Dates */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar
                size={16}
                className="text-indigo-600"
              />

              <p className="text-sm text-slate-500">
                Dates
              </p>
            </div>

            <p className="text-sm font-medium text-slate-700">
              {startDate && endDate
                ? `${formatDate(startDate)} - ${formatDate(endDate)}`
                : '—'}
            </p>
          </div>

          {/* Created */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User
                size={16}
                className="text-indigo-600"
              />

              <p className="text-sm text-slate-500">
                Created
              </p>
            </div>

            <p className="text-sm font-medium text-slate-700">
              Just now
            </p>
          </div>
        </div>
      </div>

      {/* Trip Statistics */}
      <div className="mt-4 grid grid-cols-3 divide-x divide-slate-200 rounded-2xl bg-indigo-50 px-2 py-4">
        <div className="text-center">
          <p className="text-lg font-bold text-slate-800">
            {tripDays}
          </p>

          <p className="text-xs text-slate-500">
            Days
          </p>
        </div>

        <div className="text-center">
          <p className="text-lg font-bold text-slate-800">
            {stats.places}
          </p>

          <p className="text-xs text-slate-500">
            Places
          </p>
        </div>

        <div className="text-center">
          <p className="text-lg font-bold text-slate-800">
            {stats.activities}
          </p>

          <p className="text-xs text-slate-500">
            Activities
          </p>
        </div>
      </div>
      {/* Accept Trip */}
      <button
        type="button"
        onClick={onAccept}
        disabled={isSaving || Boolean(acceptHint)}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Check size={17} />
        {isSaving
          ? 'Saving...'
          : isSaved
            ? 'Save & View Trip'
            : 'Accept Trip'}
      </button>

      {acceptHint && (
        <p className="mt-2 text-center text-xs text-slate-500">
          {acceptHint}
        </p>
      )}

      {/* AI ideas, once AI is set up */}
      {onImprove && (
        <div className='flex flex-col items-start w-full rounded-2xl bg-indigo-50 px-5 py-4 mt-4'>
            <div>
                <div className='flex items-center gap-2'>
                  <Sparkles
                  size={16}
                  className='text-indigo-600'/>
                  <h1 className='text-sm font-semibold text-slate-900'>
                    Need ideas?
                  </h1>
                </div>
                <p className='text-xs text-slate-400'>
                    Let AI fill your empty days. Your own plans stay as they are.
                </p>
            </div>
            <input
              aria-label='What do you enjoy?'
              placeholder='What do you enjoy? (optional)'
              maxLength={300}
              value={wishes}
              onChange={(e) => setWishes(e.target.value)}
              className='mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none placeholder:text-slate-400 focus:border-indigo-400'
            />
            <button
              type='button'
              onClick={onImprove}
              disabled={isImproving}
              className='text-indigo-600 text-sm font-semibold mt-3 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60'
            >
               {isImproving ? 'Finding ideas...' : 'Improve with AI'}
            </button>
            <p className='mt-2 text-xs text-slate-400'>
              Sends your destination, dates, travel type, activity names and
              this note to an AI service (Google Gemini or Groq). Never your
              notes or documents.
            </p>

            {earlierIdeas.length > 0 && (
              <EarlierIdeas
                itineraries={earlierIdeas}
                onAdd={onAddEarlier}
                isDisabled={isImproving}
              />
            )}
        </div>
      )}
    </section>
  )
}

export default TripPreview