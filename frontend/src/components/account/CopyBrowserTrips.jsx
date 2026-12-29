import { useState } from 'react'
import { CloudUpload } from 'lucide-react'
import { useData } from '../../context/useData'
import { destinations } from '../../data/destinations'
import {
  getBrowserChecklist,
  getBrowserFavorites,
  getBrowserProfileChanges,
  getBrowserTrips,
  removeBrowserData,
  removeBrowserTrip,
} from '../../utils/browserTrips'

// Offers to move trips from before accounts existed into the account
const CopyBrowserTrips = () => {
  const { profile, saveTrip, setPlaceSaved, updateProfile } = useData()
  const [trips, setTrips] = useState(getBrowserTrips)
  const [isHidden, setIsHidden] = useState(false)
  const [isCopying, setIsCopying] = useState(false)
  const [error, setError] = useState('')

  if (trips.length === 0 || isHidden) return null

  async function handleCopy() {
    setIsCopying(true)
    setError('')

    try {
      // Trips go last, so if anything fails this offer is still here
      const changes = getBrowserProfileChanges(profile)
      if (Object.keys(changes).length > 0) await updateProfile(changes)

      const newPlaces = getBrowserFavorites().filter(
        (id) =>
          destinations.some((destination) => destination.id === id) &&
          !profile.savedPlaces.includes(id)
      )
      for (const id of newPlaces) await setPlaceSaved(id, true)

      for (const { id: browserId, ...trip } of trips) {
        try {
          await saveTrip({ ...trip, checklist: getBrowserChecklist(browserId) })
        } catch (error) {
          throw new Error(`"${trip.journeyName}": ${error.message}`, {
            cause: error,
          })
        }

        // Removed straight away, so trying again can't copy it twice
        removeBrowserTrip(browserId)
      }

      removeBrowserData()
    } catch (error) {
      setError(error.message)
    }

    setTrips(getBrowserTrips())
    setIsCopying(false)
  }

  return (
    <section className="mt-6 flex flex-col gap-4 rounded-3xl bg-indigo-50 px-6 py-5 sm:flex-row sm:items-center">
      <CloudUpload size={28} className="shrink-0 text-indigo-600" />

      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-bold text-slate-900">
          {trips.length === 1
            ? 'You have 1 trip saved only in this browser'
            : `You have ${trips.length} trips saved only in this browser`}
        </h2>

        <p className="mt-1 text-sm text-slate-600">
          Move {trips.length === 1 ? 'it' : 'them'} to your account to see{' '}
          {trips.length === 1 ? 'it' : 'them'} on any device.
        </p>

        {error && (
          <p role="alert" className="mt-2 text-sm font-medium text-red-600">
            {error}
          </p>
        )}
      </div>

      <div className="flex shrink-0 gap-3">
        <button
          type="button"
          onClick={() => setIsHidden(true)}
          disabled={isCopying}
          className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-white disabled:opacity-60"
        >
          Not Now
        </button>

        <button
          type="button"
          onClick={handleCopy}
          disabled={isCopying}
          className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
        >
          {isCopying ? 'Moving...' : 'Move to My Account'}
        </button>
      </div>
    </section>
  )
}

export default CopyBrowserTrips
