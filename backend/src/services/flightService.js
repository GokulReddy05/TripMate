import { z } from 'zod'
import { currencies } from '../lib/currency.js'
import { searchFlights } from '../lib/kiwi.js'
import { HttpError } from '../middleware/errors.js'
import { addDays, NEARBY_DAYS, searchNearby } from './nearbyDates.js'

const MS_PER_DAY = 24 * 60 * 60 * 1000
const MAX_ADULTS = 9

const sortings = { best: 'quality', cheapest: 'price', fastest: 'duration' }

// How the AI asks for a search. Every field is always there, because not every
// AI service allows optional ones.
export const flightSearchSchema = {
  type: 'object',
  properties: {
    wanted: { type: 'boolean' },
    nearbyDates: { type: 'boolean' },
    fromAirport: { type: 'string' },
    toAirport: { type: 'string' },
    departDate: { type: 'string' },
    returnDate: { type: 'string' },
    isOneWay: { type: 'boolean' },
    adults: { type: 'integer' },
    directOnly: { type: 'boolean' },
    maxTotalPrice: { type: 'integer' },
    currency: { type: 'string', enum: ['any', ...currencies] },
    sortBy: { type: 'string', enum: Object.keys(sortings) },
  },
  required: [
    'wanted',
    'nearbyDates',
    'fromAirport',
    'toAirport',
    'departDate',
    'returnDate',
    'isOneWay',
    'adults',
    'directOnly',
    'maxTotalPrice',
    'currency',
    'sortBy',
  ],
  additionalProperties: false,
}

// Codes, because names can mean another place: "Goa" finds Genoa, whose code
// is GOA
const airportSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/)
  .nullable()
  .catch(null)
const dateSchema = z.iso.date().or(z.literal('')).catch('')
const countSchema = z.number().int().min(0).catch(0)
const searchSchema = z.object({
  nearbyDates: z.boolean().catch(false),
  fromAirport: airportSchema,
  toAirport: airportSchema,
  departDate: dateSchema,
  returnDate: dateSchema,
  isOneWay: z.boolean().catch(false),
  adults: countSchema,
  directOnly: z.boolean().catch(false),
  maxTotalPrice: countSchema,
  currency: z.enum(currencies).nullable().catch(null),
  sortBy: z.enum(Object.keys(sortings)).catch('best'),
})

function wrongSearch(message) {
  return new HttpError(400, 'invalid_flight_search', message)
}

// 2027-02-10 as 10/02/2027
const toKiwiDate = (date) => date.split('-').reverse().join('/')

function getDates({ departDate, returnDate, isOneWay }, trip) {
  let depart = departDate || trip?.startDate
  if (!depart) throw wrongSearch('The date of departure is missing.')

  // Leaving later than the trip's start is a flight during it, or home
  const isLater = Boolean(departDate && departDate > trip?.startDate)
  let back = isOneWay
    ? null
    : returnDate || (isLater ? null : trip?.endDate) || null

  // Flights there and back must cover the whole trip
  if (trip && back) {
    if (depart > trip.startDate) depart = trip.startDate
    if (back < trip.endDate) back = trip.endDate
  }

  // Yesterday in UTC can still be today where the user is
  const yesterday = new Date(Date.now() - MS_PER_DAY).toISOString().slice(0, 10)

  if (depart < yesterday) throw wrongSearch('The departure is in the past.')
  if (back && back < depart) {
    throw wrongSearch('The return must be after the departure.')
  }

  return { departDate: depart, returnDate: back }
}

// The first and last day of each flight when other dates are searched. For a
// trip, nobody arrives after it starts or leaves before it ends.
function getRanges({ start, end }, trip) {
  const today = new Date().toISOString().slice(0, 10)
  const range = {
    from: addDays(start, -NEARBY_DAYS),
    to: addDays(start, NEARBY_DAYS),
  }

  if (trip && start <= trip.startDate) {
    range.to = start
  } else if (trip && start >= trip.endDate) {
    range.from = start
  } else if (trip) {
    // A flight in the middle of a trip stays inside it
    if (range.from < trip.startDate) range.from = trip.startDate
    if (range.to > trip.endDate) range.to = trip.endDate
  }
  if (range.from < today) range.from = today

  if (!end) return { going: range, back: null }

  const earliest = trip ? end : addDays(end, -NEARBY_DAYS)

  return {
    going: range,
    back: {
      from: earliest < range.from ? range.from : earliest,
      to: addDays(end, NEARBY_DAYS),
    },
  }
}

// The dates of a list with flights on different days, closest first
function groupByDates(flights, { start, end }) {
  const groups = new Map()

  for (const flight of flights) {
    const dates = {
      start: flight.outbound.departure.slice(0, 10),
      end: flight.inbound?.departure.slice(0, 10) ?? null,
    }
    const key = `${dates.start} ${dates.end}`

    if (!groups.has(key)) groups.set(key, { dates, list: [] })
    groups.get(key).list.push(flight)
  }

  const getDistance = ({ dates }) =>
    Math.abs(Date.parse(dates.start) - Date.parse(start)) +
    (end ? Math.abs(Date.parse(dates.end) - Date.parse(end)) : 0)

  return [...groups.values()]
    .filter(({ dates }) => dates.start !== start || dates.end !== end)
    .toSorted((a, b) => getDistance(a) - getDistance(b))
}

// Real flights for what the AI asked, with the trip filling in what is missing.
// Nothing about the user is sent, only the airports, dates and these wishes.
// The flights can be on other dates than asked for, see searchNearby.
// isDown is true when the flight search didn't answer at all.
export async function findFlights(request, { trip, currency: usual }) {
  const search = searchSchema.parse(request)
  const { fromAirport, toAirport, directOnly, maxTotalPrice } = search

  if (!fromAirport || !toAirport) {
    throw wrongSearch(
      `The ${fromAirport ? 'arrival' : 'departure'} airport needs a code of three letters.`
    )
  }

  const asked = getDates(search, trip)
  const currency = search.currency ?? usual
  const adults = Math.min(
    search.adults || (trip && trip.travelType !== 'Solo' ? 2 : 1),
    MAX_ADULTS
  )

  const wishes = {
    flyFrom: fromAirport,
    flyTo: toAirport,
    adults,
    currency,
    sort: sortings[search.sortBy],
    // With separate tickets, a missed connection is the traveller's problem
    allow_self_transfer: false,
    ...(directOnly && { max_sector_stopovers: 0 }),
    ...(maxTotalPrice > 0 && { price_to: maxTotalPrice }),
  }
  const describe = ({ start, end }) => ({
    fromAirport,
    toAirport,
    departDate: start,
    returnDate: end,
    adults,
    currency,
  })
  const askedDates = { start: asked.departDate, end: asked.returnDate }
  const { dates, list, compared, isDown } = await searchNearby({
    dates: askedDates,
    wantsNearby: search.nearbyDates,
    prefersAsked: Boolean(trip),
    search: ({ start, end }) =>
      searchFlights({
        ...wishes,
        departureDate: toKiwiDate(start),
        ...(end && { returnDate: toKiwiDate(end) }),
      }),
    // One search for all days, because Kiwi.com refuses many quick ones
    searchOthers: async ({ start, end }) => {
      const { going, back } = getRanges({ start, end }, trip)
      const flights = await searchFlights({
        ...wishes,
        sort: sortings.cheapest,
        departureDate: toKiwiDate(going.from),
        departureDateTo: toKiwiDate(going.to),
        ...(back && {
          returnDate: toKiwiDate(back.from),
          returnDateTo: toKiwiDate(back.to),
        }),
      })

      return groupByDates(flights, { start, end })
    },
    getPrice: (flight) => flight.price,
  }).catch((error) => {
    if (error.code !== 'flights_failed') throw error

    return { dates: askedDates, list: [], compared: null, isDown: true }
  })

  return {
    search: describe(dates),
    flights: list,
    asked,
    dates,
    compared,
    isDown: Boolean(isDown),
  }
}
