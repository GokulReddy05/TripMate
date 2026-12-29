import { deleteChecklist } from './checklists'

// Trips live in this browser until the backend is added
export const TRIPS_KEY = 'tripmateTrips'

function readTrips() {
  return JSON.parse(localStorage.getItem(TRIPS_KEY)) || []
}

export function getTrips() {
  try {
    return readTrips()
  } catch {
    return []
  }
}

export function getTrip(tripId) {
  return getTrips().find((trip) => trip.id === tripId) ?? null
}

// Throws if browser storage is unavailable or unreadable
export function deleteTrip(tripId) {
  const otherTrips = readTrips().filter((trip) => trip.id !== tripId)

  localStorage.setItem(TRIPS_KEY, JSON.stringify(otherTrips))
  deleteChecklist(tripId)
}

// Adds the trip, or replaces the one with the same id.
// Throws if browser storage is unavailable, full or unreadable.
export function saveTrip(trip) {
  const otherTrips = readTrips().filter(
    (existingTrip) => existingTrip.id !== trip.id
  )

  localStorage.setItem(
    TRIPS_KEY,
    JSON.stringify([...otherTrips, trip])
  )
}
