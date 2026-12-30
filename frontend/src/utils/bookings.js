import { formatPrice } from './flightInfo'
import { formatDate, sortByTime } from './tripDates'

// Flights and hotels are normal activities in the plan. These titles tell them
// apart from the rest.
// People and the AI also write things like "Boarding flight to Zurich"
const FLIGHT = /\bflight\b/i
const LANDING = /^Land in /
const HOTEL = /^Check (in|out): /
// So that the title still fits, and the name fits a document too
const MAX_NAME = 100

export const isFlight = ({ category, title }) =>
  category === 'Transport' && FLIGHT.test(title) && !LANDING.test(title)
export const isLanding = ({ title }) => LANDING.test(title)
export const isHotel = ({ title }) => HOTEL.test(title)
export const isCheckIn = ({ title }) => title.startsWith('Check in: ')
export const isCheckOut = ({ title }) => title.startsWith('Check out: ')

// The activities of one day in the order they can happen. Ones without a time
// go last, but never after a flight that leaves for good, and check out goes
// before any flight.
export function sortActivities(activities) {
  const sorted = sortByTime(activities)
  const timed = sorted.filter(({ time }) => time)
  const untimed = sorted.filter(({ time }) => !time)
  const lastFlight = timed.findLastIndex(isFlight)

  if (lastFlight === -1) return sorted

  const isLeaving = !timed.slice(lastFlight).some(isLanding)
  const goesFirst = (activity) => isLeaving || isCheckOut(activity)
  const order = (list) => [
    ...list.filter(isCheckOut),
    ...list.filter((activity) => !isCheckOut(activity)),
  ]

  return [
    ...order(untimed.filter(goesFirst)),
    ...timed,
    ...untimed.filter((activity) => !goesFirst(activity)),
  ]
}

// The type of document that belongs to an activity, or null
export function getDocumentType(activity) {
  if (isHotel(activity)) return 'hotel'

  return activity.category === 'Transport' && !isLanding(activity)
    ? 'ticket'
    : null
}

// A file belongs to an activity when it has this name. Check in and check out
// share one, because they are the same booking.
export function getDocumentName({ title }) {
  return title.replace(HOTEL, '').slice(0, MAX_NAME).trim()
}

const joinNotes = (notes) => notes.filter(Boolean).join(' • ')

// What to add to the plan: [{ date, activity }]. Departure and arrival are local
// times such as 2027-02-10T21:15, and arrival can be empty.
export function planFlight({ from, to, toName = to, departure, arrival, notes }) {
  const [date, time] = departure.split('T')
  const [landingDate, landingTime] = arrival ? arrival.split('T') : []
  const lands =
    arrival &&
    `Lands ${landingTime}${landingDate === date ? '' : ` on ${formatDate(landingDate)}`}`

  const flight = {
    category: 'Transport',
    title: `Flight ${from} to ${to}`,
    time,
    notes: joinNotes([...notes, lands]),
  }
  const landing = {
    category: 'Transport',
    title: `Land in ${toName}`,
    time: landingTime,
    notes: '',
  }

  return [
    { date, activity: flight },
    ...(arrival ? [{ date: landingDate, activity: landing }] : []),
  ]
}

export function planHotel({ name, checkIn, checkOut, notes }) {
  const shortName = name.trim().slice(0, MAX_NAME).trim()
  const toActivity = (word, notes) => ({
    category: 'Other',
    title: `Check ${word}: ${shortName}`,
    time: '',
    notes: joinNotes(notes),
  })

  return [
    { date: checkIn, activity: toActivity('in', notes) },
    { date: checkOut, activity: toActivity('out', []) },
  ]
}

// The same for results of the assistant
export function planFoundFlight({ outbound, inbound, price }, { adults, currency }) {
  const legs = inbound ? [outbound, inbound] : [outbound]

  return legs.flatMap((leg, index) =>
    planFlight({
      from: leg.from.code,
      to: leg.to.code,
      toName: leg.to.city ? `${leg.to.city} (${leg.to.code})` : leg.to.code,
      departure: leg.departure,
      arrival: leg.arrival,
      notes: [
        leg.airlines.map(({ name }) => name).join(', '),
        leg.stops > 0 && `Via ${leg.via.join(', ')}`,
        // The price is for both ways, so it is only noted once
        index === 0 &&
          `${formatPrice(price, currency)}${inbound ? ' with return' : ''} for ${adults} adult${adults === 1 ? '' : 's'}`,
      ],
    })
  )
}

export function planFoundHotel(hotel, { checkIn, checkOut }) {
  return planHotel({
    name: hotel.name,
    checkIn,
    checkOut,
    notes: [
      hotel.distance,
      `${hotel.pricePerStay ? `${hotel.pricePerStay} in total` : `${hotel.pricePerNight} per night`} on ${hotel.site}`,
    ],
  })
}

export const isInTrip = (trip, { date }) =>
  date >= trip.startDate && date <= trip.endDate

// The trip with these plans added. Plans on other dates, and ones that are
// already there, are left out.
export function addToTrip(trip, plans) {
  const days = new Map(trip.days.map((day) => [day.date, day]))

  plans
    .filter((plan) => isInTrip(trip, plan))
    .forEach(({ date, activity }) => {
      const day = days.get(date) ?? { date, activities: [] }
      const isThere = day.activities.some(
        ({ title, time }) =>
          title === activity.title && (time ?? '') === activity.time
      )

      if (!isThere) {
        days.set(date, { ...day, activities: [...day.activities, activity] })
      }
    })

  return {
    ...trip,
    days: [...days.values()].sort((a, b) => a.date.localeCompare(b.date)),
  }
}
