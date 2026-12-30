import { hasPlace } from './photos'
import { calculateTripDays } from './tripDates'
import { formatDestination, getTripStats, getTripStatus } from './tripInfo'

const PIN_COLORS = ['#4f46e5', '#db2777', '#059669', '#2563eb', '#ea580c']

// May 2026
export function formatMonth(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

// Where the trip was, or else where its first photo with a place was taken
function getPosition(trip, photos) {
  const [longitude, latitude] = trip.destination?.geometry?.coordinates ?? []
  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    return { latitude, longitude }
  }

  const photo = photos.find(hasPlace)
  return photo
    ? { latitude: photo.latitude, longitude: photo.longitude }
    : null
}

// The sights of a trip, without meals, transport and bookings
function getHighlights(trip) {
  const titles = trip.days
    .flatMap(({ activities }) => activities)
    .filter(({ category }) => category === 'Activity')
    .map(({ title }) => title.trim())

  return [...new Set(titles)].slice(0, 4)
}

function getSummary(trip, highlights) {
  const days = calculateTripDays(trip.startDate, trip.endDate)
  const place = formatDestination(trip.destination)
  const start = `${days} ${days === 1 ? 'day' : 'days'}${place ? ` in ${place}` : ''}`
  if (highlights.length === 0) return `${start}.`

  const names = new Intl.ListFormat('en-GB').format(highlights.slice(0, 3))

  return `${start}, with ${names}.`
}

// Every completed trip is pinned by itself, newest first. A trip that isn't
// over yet joins them once it has photos.
export function getPinnedTrips(trips, memories) {
  return trips
    .map((trip) => ({
      trip,
      photos: memories.filter(({ tripId }) => tripId === trip.id),
      isVisited: getTripStatus(trip) === 'Completed',
    }))
    .filter(({ photos, isVisited }) => isVisited || photos.length > 0)
    .sort((a, b) => a.trip.startDate.localeCompare(b.trip.startDate))
    .map(({ trip, photos, isVisited }, index) => {
      const highlights = getHighlights(trip)

      return {
        id: trip.id,
        trip,
        photos,
        isVisited,
        highlights,
        // From the oldest trip on, so that a new one never changes the others
        color: PIN_COLORS[index % PIN_COLORS.length],
        position: getPosition(trip, photos),
        placeName: formatDestination(trip.destination) || trip.journeyName,
        country: trip.destination?.properties?.country ?? '',
        image: photos.find(({ url }) => url)?.url ?? trip.cover ?? null,
        places: getTripStats(trip.days).places,
        notes: photos.filter(({ caption }) => caption).length,
        summary: getSummary(trip, highlights),
      }
    })
    .reverse()
}

// Whether a trip has this text in its name, place, plan or notes
export function matchesSearch({ trip, photos, placeName }, search) {
  const text = [
    trip.journeyName,
    placeName,
    ...trip.days.flatMap(({ activities }) =>
      activities.map(({ title }) => title)
    ),
    ...photos.map(({ caption }) => caption),
  ]
    .join('\n')
    .toLowerCase()

  return text.includes(search.trim().toLowerCase())
}
