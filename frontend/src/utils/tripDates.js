// Trip dates are plain 'YYYY-MM-DD' strings. All maths is done in UTC so the
// result never depends on the user's time zone or daylight saving changes.
const MS_PER_DAY = 1000 * 60 * 60 * 24

function toUtc(date) {
  return new Date(`${date}T00:00:00Z`)
}

export function addDays(date, amount) {
  const result = toUtc(date)
  result.setUTCDate(result.getUTCDate() + amount)

  return result.toISOString().split('T')[0]
}

// The same day some months later, or the last day of a shorter month
export function addMonths(date, amount) {
  const result = toUtc(date)
  const day = result.getUTCDate()
  result.setUTCMonth(result.getUTCMonth() + amount)
  if (result.getUTCDate() !== day) result.setUTCDate(0)

  return result.toISOString().split('T')[0]
}

// Number of days in the trip, counting both the first and last day
export function calculateTripDays(start, end) {
  if (!start || !end) {
    return 0
  }

  const difference = toUtc(end) - toUtc(start)

  if (difference < 0) {
    return 0
  }

  return difference / MS_PER_DAY + 1
}

// Re-date itinerary days from a new start date and drop days past the trip end
export function fitDaysToTrip(days, startDate, tripDays) {
  return days.slice(0, tripDays).map((day, index) => ({
    ...day,
    day: index + 1,
    date: addDays(startDate, index),
  }))
}

// The itinerary with every day of the trip in it, adding empty ones at the end
export function addMissingDays(days, startDate, tripDays) {
  return Array.from(
    { length: tripDays },
    (_, index) =>
      days[index] ?? {
        id: crypto.randomUUID(),
        day: index + 1,
        date: addDays(startDate, index),
        activities: [],
      }
  )
}

// Activities without a time go last
export function sortByTime(activities) {
  return [...activities].sort((a, b) =>
    (a.time || '99:99').localeCompare(b.time || '99:99')
  )
}

// Today's date where the user is, as 'YYYY-MM-DD'
export function getToday() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${now.getFullYear()}-${month}-${day}`
}

// Whole calendar days from one date to another
export function daysBetween(from, to) {
  return (toUtc(to) - toUtc(from)) / MS_PER_DAY
}

// 15 Oct 2026
export function formatDate(date) {
  if (!date) return ''

  return toUtc(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

// Thu, Oct 15
export function formatDayDate(date) {
  if (!date) return ''

  return toUtc(date).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

// '18:30' as '18:30' or '6:30 PM', following the user's setting
export function formatTime(time, timeFormat) {
  if (!time || timeFormat !== '12h') return time

  const [hours, minutes] = time.split(':')
  const hour = Number(hours)

  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? 'AM' : 'PM'}`
}
