import { toTripDestination } from '../data/destinations'
import { daysBetween } from '../utils/tripDates'
import { callApi } from './client'

// The pages use the destination shape of the place search
export function fromApi(trip) {
  const { name, country, longitude, latitude } = trip.destination

  return {
    ...trip,
    destination: toTripDestination({
      name,
      country,
      coordinates: longitude === null ? null : [longitude, latitude],
    }),
    days: trip.days.map((day) => ({
      ...day,
      day: daysBetween(trip.startDate, day.date) + 1,
    })),
  }
}

export function toApiDestination({ properties, geometry }) {
  const [longitude, latitude] = geometry?.coordinates ?? [null, null]
  const country = properties.country ?? ''

  return {
    name: properties.name || properties.city || country,
    country,
    longitude,
    latitude,
  }
}

function toApi(trip) {
  return {
    journeyName: trip.journeyName,
    travelType: trip.travelType,
    destination: toApiDestination(trip.destination),
    startDate: trip.startDate,
    endDate: trip.endDate,
    cover: trip.cover ?? null,
    days: trip.days.map(({ date, activities }) => ({
      date,
      activities: activities.map((activity) => ({
        category: activity.category,
        title: activity.title,
        time: activity.time ?? '',
        notes: activity.notes ?? '',
        aiItineraryId: activity.aiItineraryId ?? null,
      })),
    })),
  }
}

export async function fetchTrips() {
  const { trips } = await callApi('/trips')

  return trips.map(fromApi)
}

// Adds the trip, or updates it when it already has an id. Only a new trip can
// bring a checklist; later changes go through sendChecklist.
export async function sendTrip(trip) {
  const data = await callApi(trip.id ? `/trips/${trip.id}` : '/trips', {
    method: trip.id ? 'PUT' : 'POST',
    body: trip.id
      ? toApi(trip)
      : { ...toApi(trip), checklist: trip.checklist },
  })

  return fromApi(data.trip)
}

export function removeTrip(tripId) {
  return callApi(`/trips/${tripId}`, { method: 'DELETE' })
}

export function sendChecklist(tripId, items) {
  return callApi(`/trips/${tripId}/checklist`, {
    method: 'PUT',
    body: { items: items.map(({ label, isDone }) => ({ label, isDone })) },
  })
}

// [{ date, kind, condition, high, low, rainChance }]
export async function fetchWeather(tripId) {
  return (await callApi(`/trips/${tripId}/weather`)).days
}
