import { activityCategories } from '../data/activityCategories'
import { calculateTripDays, daysBetween, getToday } from './tripDates'

export function getTripStats(days) {
  const activities = days.flatMap((day) => day.activities)

  const placeTitles = activities
    .filter(
      (activity) =>
        activityCategories.find(
          (category) => category.name === activity.category
        )?.isPlace
    )
    .map((activity) => activity.title.trim().toLowerCase())

  return {
    activities: activities.length,
    // Visiting the same place twice counts once
    places: new Set(placeTitles).size,
  }
}

export function formatDestination(destination) {
  const { name, country } = destination?.properties ?? {}

  return [...new Set([name, country].filter(Boolean))].join(', ')
}

export function getTripStatus(trip, today = getToday()) {
  if (today < trip.startDate) return 'Upcoming'
  if (today > trip.endDate) return 'Completed'

  return 'Ongoing'
}

// The trip happening now, or else the one starting soonest
export function getNextTrip(trips, today = getToday()) {
  return (
    trips
      .filter((trip) =>
        ['Ongoing', 'Upcoming'].includes(getTripStatus(trip, today))
      )
      .sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ?? null
  )
}

// Text for the countdown tickets: "Starts in 12 Days" or "Day 2 of 8"
export function getCountdown(trip, today = getToday()) {
  const daysLeft = daysBetween(today, trip.startDate)

  if (daysLeft > 0) {
    return {
      label: 'Starts in',
      value: daysLeft,
      unit: daysLeft === 1 ? 'Day' : 'Days',
    }
  }

  return {
    label: 'Day',
    value: 1 - daysLeft,
    unit: `of ${calculateTripDays(trip.startDate, trip.endDate)}`,
  }
}

const statusOrder = ['Ongoing', 'Upcoming', 'Completed']

// Current and next trips first; completed trips newest first
export function sortTrips(trips) {
  return [...trips].sort((a, b) => {
    const statusA = getTripStatus(a)
    const statusB = getTripStatus(b)

    if (statusA !== statusB) {
      return statusOrder.indexOf(statusA) - statusOrder.indexOf(statusB)
    }

    return statusA === 'Completed'
      ? b.startDate.localeCompare(a.startDate)
      : a.startDate.localeCompare(b.startDate)
  })
}
