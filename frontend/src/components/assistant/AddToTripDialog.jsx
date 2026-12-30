import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../../context/useData'
import { addToTrip, isInTrip } from '../../utils/bookings'
import {
  applyPlanFixes,
  getFixKey,
  getPlanFixes,
} from '../../utils/planFixes'
import { formatDayDate, formatTime } from '../../utils/tripDates'
import FormDialog from '../common/FormDialog'
import PlanFixes from '../trips/PlanFixes'

// Shows what will be added to which trip. plans is [{ date, activity }].
const AddToTripDialog = ({ plans, onAdded, onClose }) => {
  const { trips, saveTrip, profile } = useData()
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Trips on these dates, with the one that fits best first
  const countFitting = (trip) =>
    plans.filter((plan) => isInTrip(trip, plan)).length
  const fittingTrips = trips
    .filter((trip) => countFitting(trip) > 0)
    .sort((a, b) => countFitting(b) - countFitting(a))
  const [tripId, setTripId] = useState(fittingTrips[0]?.id)
  const trip = fittingTrips.find(({ id }) => id === tripId)
  // The rest of the plan has to fit the flights
  const newTrip = trip && addToTrip(trip, plans)
  const fixes = trip ? getPlanFixes(newTrip) : []
  const [skipped, setSkipped] = useState([])

  async function handleSubmit() {
    setIsSaving(true)
    setError('')

    try {
      await saveTrip(
        applyPlanFixes(
          newTrip,
          fixes.filter((fix) => !skipped.includes(getFixKey(fix)))
        )
      )
      onAdded({
        tripId: trip.id,
        date: plans.find((plan) => isInTrip(trip, plan)).date,
      })
      return true
    } catch (error) {
      setError(`Not added. ${error.details?.[0]?.message ?? error.message}`)
      setIsSaving(false)
      return false
    }
  }

  return (
    <FormDialog
      title="Add to your trip"
      description="This only adds it to your plan. Book it on the seller's site."
      error={error}
      isBusy={isSaving}
      canSubmit={Boolean(trip)}
      submitLabel="Add"
      busyLabel="Adding..."
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      {!trip ? (
        <p className="rounded-xl bg-indigo-50 px-4 py-3 text-sm text-slate-700">
          None of your trips are on these dates.{' '}
          <Link
            to="/plan-trip"
            className="font-semibold text-indigo-600 hover:underline"
          >
            Plan a trip
          </Link>
        </p>
      ) : (
        <>
          <label className="block text-sm font-medium text-slate-700">
            Trip
            <select
              value={tripId}
              onChange={(e) => setTripId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-400"
            >
              {fittingTrips.map(({ id, journeyName }) => (
                <option key={id} value={id}>
                  {journeyName}
                </option>
              ))}
            </select>
          </label>

          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 px-4">
            {plans.map((plan) => (
              <li key={plan.date + plan.activity.title} className="py-2.5">
                <p className="break-words text-sm font-semibold text-slate-800">
                  {plan.activity.title}
                </p>
                <p className="text-xs text-slate-500">
                  {formatDayDate(plan.date)}{' '}
                  {formatTime(plan.activity.time, profile.timeFormat)}
                  {!isInTrip(trip, plan) && (
                    <span className="font-medium text-amber-700">
                      {' '}
                      • Outside this trip's dates, not added
                    </span>
                  )}
                </p>
              </li>
            ))}
          </ul>

          {fixes.length > 0 && (
            <div>
              <p className="mb-1.5 text-sm font-medium text-slate-700">
                These don't fit the flights, so they move too
              </p>
              <PlanFixes
                fixes={fixes}
                skipped={skipped}
                onSkip={setSkipped}
              />
            </div>
          )}
        </>
      )}
    </FormDialog>
  )
}

export default AddToTripDialog
