import { useState } from 'react'
import { Coffee, Plus, Sparkles } from 'lucide-react'
import { askForFreeTime } from '../../api/ai'
import { useData } from '../../context/useData'
import { formatTime } from '../../utils/tripDates'

// A free part of a day, with ideas from the AI to fill it
const FreeTime = ({ trip, date, from, to, isAiReady }) => {
  const { profile, saveTrip } = useData()
  const [ideas, setIdeas] = useState([])
  const [isThinking, setIsThinking] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const toText = (time) => formatTime(time, profile.timeFormat)

  async function handleAsk() {
    setIsThinking(true)
    setError('')

    try {
      setIdeas(await askForFreeTime(trip, date, { from, to }))
    } catch (error) {
      setError(error.message)
    }

    setIsThinking(false)
  }

  async function handleAdd(idea) {
    const day = trip.days.find((item) => item.date === date)
    const others = trip.days.filter((item) => item.date !== date)

    setIsSaving(true)
    setError('')

    try {
      await saveTrip({
        ...trip,
        days: [
          ...others,
          { date, activities: [...(day?.activities ?? []), idea] },
        ],
      })
      setIdeas([])
    } catch (error) {
      setError(`Not added. ${error.message}`)
    }

    setIsSaving(false)
  }

  return (
    <div className="my-3 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2 text-sm text-slate-600">
          <Coffee size={17} className="shrink-0 text-indigo-600" />
          <span>
            Free from about{' '}
            <span className="font-semibold text-slate-800">
              {toText(from)} to {toText(to)}
            </span>
          </span>
        </p>

        {isAiReady && (
          <button
            type="button"
            onClick={handleAsk}
            disabled={isThinking || isSaving}
            title="Sends this day's plan to an AI service, never your notes"
            className="flex shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-indigo-600 shadow-sm transition hover:bg-indigo-50 disabled:opacity-60"
          >
            <Sparkles size={13} />
            {isThinking
              ? 'Thinking...'
              : ideas.length > 0
                ? 'Other Ideas'
                : 'Fill With AI'}
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {error}
        </p>
      )}

      {ideas.length > 0 && (
        <>
          <ul className="mt-2 divide-y divide-indigo-100">
            {ideas.map((idea) => (
              <li
                key={idea.title}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-slate-800">
                    {toText(idea.time)} • {idea.title}
                  </p>
                  <p className="break-words text-xs text-slate-500">
                    {idea.notes}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleAdd(idea)}
                  disabled={isSaving}
                  aria-label={`Add ${idea.title}`}
                  className="flex shrink-0 items-center gap-1 rounded-lg border border-indigo-500 px-2.5 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50 disabled:opacity-60"
                >
                  <Plus size={13} />
                  Add
                </button>
              </li>
            ))}
          </ul>

          <p className="mt-1 text-xs text-slate-500">
            Suggested by AI. Check that a place is open before you go.
          </p>
        </>
      )}
    </div>
  )
}

export default FreeTime
