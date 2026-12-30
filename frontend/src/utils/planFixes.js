import { isCheckIn, isCheckOut, isFlight, isLanding } from './bookings'
import { addDays, calculateTripDays, daysBetween } from './tripDates'

// All times here are minutes since the start of the trip, in local time
const HOUR = 60
const DAY = 24 * HOUR
const DAY_START = 9 * HOUR
const DAY_END = 21 * HOUR
// Like in the free time: each activity is counted as two hours
const ACTIVITY_LENGTH = 2 * HOUR
const STEP = 30
// Being at the airport, with an hour for the activity before it
const BEFORE_FLIGHT = 3 * HOUR
// A train or taxi to the airport can leave later
const TRANSPORT_BEFORE_FLIGHT = 1 * HOUR
const AFTER_LANDING = 1 * HOUR
const LONGEST_LAYOVER = 6 * HOUR
// Dinner can't become breakfast
const MAX_MEAL_SHIFT = 3 * HOUR
// And nobody wants two dinners in a row
const BETWEEN_MEALS = 4 * HOUR

const isTransport = ({ category }) => category === 'Transport'
const isMeal = ({ category }) => category === 'Food'
const pad = (value) => String(value).padStart(2, '0')

function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number)

  return hours * HOUR + minutes
}

const toTime = (minutes) =>
  `${pad(Math.floor(minutes / HOUR))}:${pad(minutes % HOUR)}`

// [{ activity, day, start }]. start is null without a time.
function listPlans(trip) {
  return trip.days.flatMap(({ date, activities }) => {
    const day = daysBetween(trip.startDate, date)

    return activities.map((activity) => ({
      activity,
      day,
      start: activity.time ? day * DAY + toMinutes(activity.time) : null,
    }))
  })
}

// Flights with their landing: [{ from, to, leaves, lands }]. leaves or lands is
// null when it isn't known. Flights with a short stop in between count as one.
function listJourneys(plans) {
  const events = plans
    .filter(
      ({ activity, start }) =>
        start !== null && (isFlight(activity) || isLanding(activity))
    )
    .sort((a, b) => a.start - b.start)
  const flights = []

  for (const { activity, start } of events) {
    const last = flights.at(-1)

    if (isFlight(activity)) {
      const [, from = '', to = ''] =
        activity.title.match(/^Flight (.+) to (.+)$/) ?? []

      flights.push({ from, to, leaves: start, lands: null })
    } else if (last && last.lands === null && start - last.leaves < 1.5 * DAY) {
      last.lands = start
    } else {
      flights.push({ from: '', to: '', leaves: null, lands: start })
    }
  }

  return flights.reduce((journeys, flight) => {
    const last = journeys.at(-1)
    const isLayover =
      last &&
      last.lands !== null &&
      flight.leaves !== null &&
      flight.leaves - last.lands <= LONGEST_LAYOVER &&
      (!flight.to || flight.to !== last.from)

    return isLayover
      ? [
          ...journeys.slice(0, -1),
          { ...last, to: flight.to, lands: flight.lands },
        ]
      : [...journeys, flight]
  }, [])
}

// The flight that starts the trip, the one that ends it, and those in between
function sortJourneys(trip, plans) {
  const journeys = listJourneys(plans)
  if (journeys.length === 0) return null

  const lastDay = calculateTripDays(trip.startDate, trip.endDate) - 1
  const dayOf = ({ leaves, lands }) => Math.floor((leaves ?? lands) / DAY)
  const first = journeys[0]
  const last = journeys.at(-1)
  const isReturn =
    journeys.length > 1 && first.from !== '' && first.from === last.to
  const arrival = dayOf(first) === 0 || isReturn ? first : null
  const departure =
    last !== arrival &&
    last.leaves !== null &&
    (isReturn || dayOf(last) === lastDay)
      ? last
      : null

  return {
    arrival,
    departure,
    others: journeys.filter((item) => item !== arrival && item !== departure),
    lastDay,
  }
}

function createRules({ arrival, departure, others }) {
  // When there is time for things at the destination
  const from = arrival
    ? arrival.lands === null
      ? arrival.leaves + BEFORE_FLIGHT
      : arrival.lands + AFTER_LANDING
    : -Infinity
  const getEnd = (flight, activity) =>
    flight.leaves -
    (isTransport(activity) ? TRANSPORT_BEFORE_FLIGHT : BEFORE_FLIGHT)

  function isPossible(activity, start) {
    if (start < from) return false
    if (departure && start > getEnd(departure, activity)) return false

    return others.every(
      (flight) =>
        flight.leaves === null ||
        start <= getEnd(flight, activity) ||
        start >= (flight.lands ?? flight.leaves + ACTIVITY_LENGTH) + AFTER_LANDING
    )
  }

  // Getting to the first airport, or home from the last one
  function isOnTheWay(activity, day, start) {
    if (!isTransport(activity)) return false

    const isBefore =
      arrival?.leaves != null &&
      (start === null
        ? day <= Math.floor(arrival.leaves / DAY)
        : start < arrival.leaves)
    const isAfter =
      departure?.lands != null && start !== null && start >= departure.lands

    return isBefore || isAfter
  }

  // Whether something without a time can happen on a day
  const hasRoom = (activity, day) => {
    for (
      let start = day * DAY + DAY_START;
      start <= day * DAY + DAY_END;
      start += STEP
    ) {
      if (isPossible(activity, start)) return true
    }

    return false
  }

  const isTooEarly = ({ start }) => start !== null && start < from

  return { isPossible, isOnTheWay, hasRoom, isTooEarly }
}

// The free time that is closest to the old one, as the same kind of number
function findTime(activity, day, start, taken, isPossible) {
  const old = day * DAY + (start % DAY)
  const options = []

  for (let time = DAY_START; time <= DAY_END; time += STEP) {
    const option = day * DAY + time

    if (
      isPossible(activity, option) &&
      (!isMeal(activity) || Math.abs(option - old) <= MAX_MEAL_SHIFT) &&
      taken.every(
        (other) =>
          Math.abs(other.start - option) >=
          (isMeal(activity) && isMeal(other.activity)
            ? BETWEEN_MEALS
            : ACTIVITY_LENGTH)
      )
    ) {
      options.push(option)
    }
  }

  return options.sort((a, b) => Math.abs(a - old) - Math.abs(b - old))[0]
}

export const getFixKey = ({ from, activity }) =>
  `${from.date} ${from.time} ${activity.title}`

// What can't happen because of the flights, and where it could go instead:
// [{ activity, from: { date, time }, to: { date, time } }]. An empty time means
// that the day has room, but no free two hours.
export function getPlanFixes(trip) {
  const plans = listPlans(trip)
  const journeys = sortJourneys(trip, plans)
  if (!journeys) return []

  const { arrival, lastDay } = journeys
  const { isPossible, isOnTheWay, hasRoom, isTooEarly } =
    createRules(journeys)
  const landingDay =
    arrival?.lands == null ? null : Math.floor(arrival.lands / DAY)

  const doesFit = ({ activity, day, start }) => {
    if (
      isFlight(activity) ||
      isLanding(activity) ||
      isCheckOut(activity) ||
      isOnTheWay(activity, day, start)
    ) {
      return true
    }

    // A hotel can be reached late at night, but not before landing
    if (isCheckIn(activity)) return landingDay === null || day >= landingDay

    return start === null ? hasRoom(activity, day) : isPossible(activity, start)
  }

  const misfits = plans.filter((plan) => !doesFit(plan))
  const taken = plans
    .filter((plan) => plan.start !== null && !misfits.includes(plan))
    .filter(({ activity }) => !isLanding(activity))
  const days = Array.from({ length: lastDay + 1 }, (_, day) => day)

  // The first one gets the time closest to the flight, so this keeps their
  // order. Transport goes before everything, because it leads to the airport.
  return misfits
    .sort(
      (a, b) =>
        isTransport(b.activity) - isTransport(a.activity) ||
        (isTooEarly(a) && isTooEarly(b)
          ? a.start - b.start
          : b.start - a.start)
    )
    .flatMap(({ activity, day, start }) => {
      const nearest = days
        .filter((other) => hasRoom(activity, other))
        .sort((a, b) => Math.abs(a - day) - Math.abs(b - day))
      const fix = (toDay, time = null) => {
        if (time !== null) taken.push({ activity, start: time })

        return [
          {
            activity,
            from: {
              date: addDays(trip.startDate, day),
              time: activity.time ?? '',
            },
            to: {
              date: addDays(trip.startDate, toDay),
              time: time === null ? '' : toTime(time % DAY),
            },
          },
        ]
      }

      if (isCheckIn(activity)) return landingDay <= lastDay ? fix(landingDay) : []
      if (nearest.length === 0) return []
      if (start === null) return fix(nearest[0])

      for (const option of nearest) {
        const time = findTime(activity, option, start, taken, isPossible)
        if (time !== undefined) return fix(option, time)
      }

      return fix(nearest[0])
    })
}

// The trip with these changes made
export function applyPlanFixes(trip, fixes) {
  const days = new Map(
    trip.days.map(({ activities, ...day }) => [
      day.date,
      {
        ...day,
        activities: activities.filter(
          (activity) => !fixes.some((fix) => fix.activity === activity)
        ),
      },
    ])
  )

  for (const { activity, to } of fixes) {
    const day = days.get(to.date) ?? { date: to.date, activities: [] }
    days.set(to.date, {
      ...day,
      activities: [...day.activities, { ...activity, time: to.time }],
    })
  }

  return {
    ...trip,
    days: [...days.values()].sort((a, b) => a.date.localeCompare(b.date)),
  }
}
