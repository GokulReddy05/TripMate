import { z } from 'zod'
import { currencies, guessCurrency } from '../lib/currency.js'
import { searchFlights } from '../lib/kiwi.js'
import { HttpError } from '../middleware/errors.js'

const MS_PER_DAY = 24 * 60 * 60 * 1000
const MAX_ADULTS = 9

const sortings = { best: 'quality', cheapest: 'price', fastest: 'duration' }

// How the AI asks for a search. Every field is always there, because not every
// AI service allows optional ones.
export const flightSearchSchema = {
  type: 'object',
  properties: {
    wanted: { type: 'boolean' },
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
  const depart = departDate || trip?.startDate
  if (!depart) throw wrongSearch('The date of departure is missing.')

  // With its own departure date, a search doesn't take the return from the trip
  const back = isOneWay
    ? null
    : returnDate || (departDate ? null : trip?.endDate) || null

  // Yesterday in UTC can still be today where the user is
  const yesterday = new Date(Date.now() - MS_PER_DAY).toISOString().slice(0, 10)

  if (depart < yesterday) throw wrongSearch('The departure is in the past.')
  if (back && back < depart) {
    throw wrongSearch('The return must be after the departure.')
  }

  return { departDate: depart, returnDate: back }
}

// Real flights for what the AI asked, with the trip filling in what is missing.
// Nothing about the user is sent, only the airports, dates and these wishes.
export async function findFlights(request, { trip, timeZone }) {
  const search = searchSchema.parse(request)
  const { fromAirport, toAirport, directOnly, maxTotalPrice } = search

  if (!fromAirport || !toAirport) {
    throw wrongSearch(
      `The ${fromAirport ? 'arrival' : 'departure'} airport needs a code of three letters.`
    )
  }

  const dates = getDates(search, trip)
  const currency = search.currency ?? guessCurrency(timeZone)
  const adults = Math.min(
    search.adults || (trip && trip.travelType !== 'Solo' ? 2 : 1),
    MAX_ADULTS
  )

  const flights = await searchFlights({
    flyFrom: fromAirport,
    flyTo: toAirport,
    departureDate: toKiwiDate(dates.departDate),
    ...(dates.returnDate && { returnDate: toKiwiDate(dates.returnDate) }),
    adults,
    currency,
    sort: sortings[search.sortBy],
    // With separate tickets, a missed connection is the traveller's problem
    allow_self_transfer: false,
    ...(directOnly && { max_sector_stopovers: 0 }),
    ...(maxTotalPrice > 0 && { price_to: maxTotalPrice }),
  })

  return {
    search: { fromAirport, toAirport, ...dates, adults, currency },
    flights,
  }
}
