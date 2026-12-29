// Trips saved in this browser before accounts existed. They can be copied to
// an account, and nothing new is stored here.
const TRIPS_KEY = 'tripmateTrips'
const CHECKLISTS_KEY = 'tripmateChecklists'
const FAVORITES_KEY = 'tripmateFavorites'
const PROFILE_KEY = 'tripmateProfile'
const SETTINGS_KEY = 'tripmateSettings'

const oldKeys = [
  TRIPS_KEY,
  CHECKLISTS_KEY,
  FAVORITES_KEY,
  PROFILE_KEY,
  SETTINGS_KEY,
]

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

export function getBrowserTrips() {
  const trips = read(TRIPS_KEY)

  return Array.isArray(trips) ? trips : []
}

// Undefined when the trip's checklist was never changed
export function getBrowserChecklist(tripId) {
  const items = read(CHECKLISTS_KEY)?.[tripId]

  return Array.isArray(items)
    ? items.map(({ label, done }) => ({ label, isDone: Boolean(done) }))
    : undefined
}

export function getBrowserFavorites() {
  const favorites = read(FAVORITES_KEY)

  return Array.isArray(favorites) ? favorites : []
}

// Old details and settings that don't replace anything typed in the account
export function getBrowserProfileChanges(profile) {
  const { homeCity, about } = read(PROFILE_KEY) ?? {}
  const { travelType, timeFormat } = read(SETTINGS_KEY) ?? {}

  return {
    ...(homeCity && !profile.homeCity && { homeCity }),
    ...(about && !profile.about && { about }),
    ...(travelType && { travelType }),
    ...(timeFormat && { timeFormat }),
  }
}

export function removeBrowserTrip(tripId) {
  const others = getBrowserTrips().filter((trip) => trip.id !== tripId)

  localStorage.setItem(TRIPS_KEY, JSON.stringify(others))
}

export function removeBrowserData() {
  oldKeys.forEach((key) => localStorage.removeItem(key))
}
