import { isFlight, isHotel, isLanding } from './bookings'

// Activities only have a start time, so each one is counted as two hours
const ACTIVITY_MINUTES = 2 * 60
const MIN_FREE_MINUTES = 2 * 60
// Getting to the airport and waiting there
const AIRPORT_MINUTES = 2 * 60
const DAY_START = 9 * 60
const DAY_END = 21 * 60

function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number)

  return hours * 60 + minutes
}

function toTime(minutes) {
  const pad = (value) => String(value).padStart(2, '0')

  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
}

// The free parts of a day: [{ from, to, beforeId }]. beforeId is the activity
// that comes next, or null at the end of the day. Give `now` ('HH:MM') when the
// day is today, so that nothing in the past is offered.
export function getFreeTime(sortedActivities, { isFirstDay, isLastDay, now }) {
  const timed = sortedActivities.filter((activity) => activity.time)

  // Without any times there is no telling when the user is free
  if (timed.length === 0 && !sortedActivities.every(isHotel)) return []

  const earliest = now ? Math.ceil(toMinutes(now) / 30) * 30 : 0
  const slots = []
  let freeFrom = DAY_START

  timed.forEach((activity, index) => {
    const { id, time } = activity
    const start = toMinutes(time)
    const isInTheAir =
      isLanding(activity) || (index > 0 && isFlight(timed[index - 1]))

    // Before the first plan of a trip people are usually still arriving
    if (!isInTheAir && (index > 0 || !isFirstDay)) {
      slots.push({
        from: freeFrom,
        to: Math.min(
          isFlight(activity) ? start - AIRPORT_MINUTES : start,
          DAY_END
        ),
        beforeId: id,
      })
    }

    freeFrom = Math.max(freeFrom, start + ACTIVITY_MINUTES)
  })

  // After the last plan of a trip they are on their way home
  const isLeaving = timed.length > 0 && (isLastDay || isFlight(timed.at(-1)))

  if (!isLeaving) {
    slots.push({ from: freeFrom, to: DAY_END, beforeId: null })
  }

  return slots
    .map((slot) => ({ ...slot, from: Math.max(slot.from, earliest) }))
    .filter(({ from, to }) => to - from >= MIN_FREE_MINUTES)
    .map(({ from, to, beforeId }) => ({
      from: toTime(from),
      to: toTime(to),
      beforeId,
    }))
}
