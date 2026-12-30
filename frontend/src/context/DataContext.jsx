import { startTransition, useEffect, useRef, useState } from 'react'
import {
  fetchProfile,
  removeAllData,
  sendProfile,
  sendSavedPlace,
} from '../api/profile'
import {
  fetchTrips,
  removeTrip,
  sendChecklist,
  sendTrip,
} from '../api/trips'
import { setTimeZone } from '../utils/tripDates'
import { useAuth } from './useAuth'
import { DataContext } from './useData'
import { useToday } from './useToday'

const DataProvider = ({ children }) => {
  const { user, isLoading: isAuthLoading } = useAuth()
  const userId = user?.id
  // A new day updates every page, because trips start and end
  const today = useToday()

  // { userId, trips, profile } or { userId, error }
  const [loaded, setLoaded] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const lastChecklistSave = useRef(Promise.resolve())

  // Ignore what was loaded for someone who has since logged out
  const data = userId && loaded?.userId === userId ? loaded : null

  useEffect(() => {
    // Until the user's own is known, and after logging out
    setTimeZone('')
    if (!userId) return

    let isCurrent = true

    Promise.all([fetchTrips(), fetchProfile()])
      .then(([trips, profile]) => ({ userId, trips, profile }))
      .catch((error) => ({ userId, error: error.message }))
      .then((result) => {
        if (!isCurrent) return

        setTimeZone(result.profile?.timeZone)
        setLoaded(result)
      })

    return () => {
      isCurrent = false
    }
  }, [userId, attempt])

  function change(update) {
    setLoaded((current) =>
      current?.userId === userId && current.trips
        ? { ...current, ...update(current) }
        : current
    )
  }

  function showProfile(profile, others) {
    setTimeZone(profile.timeZone)
    change(() => ({ ...others, profile }))
  }

  function reload() {
    setLoaded(null)
    setAttempt((count) => count + 1)
  }

  // Shows a trip that is already saved
  function showTrip(saved) {
    change(({ trips }) => ({
      trips: [...trips.filter((other) => other.id !== saved.id), saved],
    }))
  }

  async function saveTrip(trip) {
    const saved = await sendTrip(trip)

    showTrip(saved)

    return saved
  }

  async function deleteTrip(tripId) {
    await removeTrip(tripId)

    // Together with the page change that follows, so the deleted trip's page
    // doesn't show "not found" for a moment
    startTransition(() => {
      change(({ trips }) => ({
        trips: trips.filter((trip) => trip.id !== tripId),
      }))
    })
  }

  // Shows the change straight away, and undoes it if saving fails
  async function saveChecklist({ id: tripId, checklist: previous }, checklist) {
    const show = (items, onlyIf) =>
      change(({ trips }) => ({
        trips: trips.map((trip) =>
          trip.id === tripId && (!onlyIf || trip.checklist === onlyIf)
            ? { ...trip, checklist: items }
            : trip
        ),
      }))

    show(checklist)

    // One at a time, so quick changes are saved in the right order
    const save = lastChecklistSave.current.then(() =>
      sendChecklist(tripId, checklist)
    )
    lastChecklistSave.current = save.catch(() => {})

    try {
      await save
    } catch (error) {
      show(previous, checklist)
      throw error
    }
  }

  async function updateProfile(changes) {
    showProfile(await sendProfile(changes))
  }

  // Shows the change straight away, and undoes it if saving fails
  async function setPlaceSaved(placeId, isSaved) {
    const show = (value) =>
      change(({ profile }) => {
        const others = profile.savedPlaces.filter((id) => id !== placeId)

        return {
          profile: {
            ...profile,
            savedPlaces: value ? [...others, placeId] : others,
          },
        }
      })

    show(isSaved)

    try {
      await sendSavedPlace(placeId, isSaved)
    } catch (error) {
      show(!isSaved)
      throw error
    }
  }

  async function deleteAllData() {
    await removeAllData()

    showProfile(await fetchProfile(), { trips: [] })
  }

  return (
    <DataContext
      value={{
        today,
        trips: data?.trips ?? [],
        profile: data?.profile ?? null,
        error: data?.error ?? '',
        isLoading: isAuthLoading || Boolean(userId && !data),
        reload,
        showTrip,
        saveTrip,
        deleteTrip,
        saveChecklist,
        updateProfile,
        setPlaceSaved,
        deleteAllData,
      }}
    >
      {children}
    </DataContext>
  )
}

export default DataProvider
