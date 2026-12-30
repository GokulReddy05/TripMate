import { z } from 'zod'
import { findPlace } from '../lib/places.js'
import { searchHotels } from '../lib/trivago.js'
import { HttpError } from '../middleware/errors.js'
import { addDays, getOtherDates, searchNearby } from './nearbyDates.js'

const MS_PER_DAY = 24 * 60 * 60 * 1000
const MAX_NIGHTS = 30
const MAX_GUESTS = 12
const MAX_ROOMS = 6

// trivago has a site for each country, with prices in its currency
const markets = {
  INR: 'IN',
  USD: 'US',
  EUR: 'DE',
  GBP: 'GB',
  CHF: 'CH',
  AUD: 'AU',
  CAD: 'CA',
  JPY: 'JP',
  SGD: 'SG',
  AED: 'AE',
}
const needs = [
  'freeCancellation',
  'breakfastIncluded',
  'freeWiFi',
  'parking',
  'pool',
  'kitchen',
  'petFriendly',
]

// How the AI asks for a search. Every field is always there, because not every
// AI service allows optional ones.
export const hotelSearchSchema = {
  type: 'object',
  properties: {
    wanted: { type: 'boolean' },
    nearbyDates: { type: 'boolean' },
    place: { type: 'string' },
    country: { type: 'string' },
    checkIn: { type: 'string' },
    checkOut: { type: 'string' },
    guests: { type: 'integer' },
    rooms: { type: 'integer' },
    maxPricePerNight: { type: 'integer' },
    currency: { type: 'string', enum: ['any', ...Object.keys(markets)] },
    minRating: { type: 'string', enum: ['any', '7', '8'] },
    minStars: { type: 'integer' },
    needs: { type: 'array', items: { type: 'string', enum: needs } },
  },
  required: [
    'wanted',
    'nearbyDates',
    'place',
    'country',
    'checkIn',
    'checkOut',
    'guests',
    'rooms',
    'maxPricePerNight',
    'currency',
    'minRating',
    'minStars',
    'needs',
  ],
  additionalProperties: false,
}

const countSchema = z.number().int().min(0).catch(0)
const searchSchema = z.object({
  nearbyDates: z.boolean().catch(false),
  place: z.string().trim().max(200).catch(''),
  country: z.string().trim().max(100).catch(''),
  checkIn: z.iso.date().or(z.literal('')).catch(''),
  checkOut: z.iso.date().or(z.literal('')).catch(''),
  guests: countSchema,
  rooms: countSchema,
  maxPricePerNight: countSchema,
  currency: z.enum(Object.keys(markets)).nullable().catch(null),
  minRating: z.enum(['7', '8']).nullable().catch(null),
  minStars: countSchema,
  needs: z.array(z.enum(needs)).catch([]),
})

// '₹14,000' as 14000
const toNumber = (price) => Number(price.replace(/[^\d.]/g, '')) || Infinity

function wrongSearch(message) {
  return new HttpError(400, 'invalid_hotel_search', message)
}

function getStay({ checkIn, checkOut }, trip) {
  const start = checkIn || trip?.startDate
  if (!start) throw wrongSearch('The dates are missing.')

  // A trip of one day still needs one night
  const nextDay = addDays(start, 1)
  let end = checkOut || (checkIn ? nextDay : trip.endDate)
  if (!checkOut && end <= start) end = nextDay

  const nights = (Date.parse(end) - Date.parse(start)) / MS_PER_DAY

  // Yesterday in UTC can still be today where the user is
  if (start < addDays(new Date().toISOString().slice(0, 10), -1)) {
    throw wrongSearch('The first night is in the past.')
  }
  if (nights < 1) throw wrongSearch('Check-out must be after check-in.')
  if (nights > MAX_NIGHTS) {
    throw wrongSearch(`A stay can have up to ${MAX_NIGHTS} nights.`)
  }

  return { checkIn: start, checkOut: end }
}

async function getPlace({ place, country }, trip) {
  const destination = trip?.destination

  if (!place && !destination) throw wrongSearch('The place is missing.')

  // The AI sometimes repeats the trip's own place
  const isTripPlace =
    !place || place.toLowerCase() === destination?.name.toLowerCase()

  if (
    isTripPlace &&
    destination.latitude !== null &&
    destination.longitude !== null
  ) {
    return destination
  }

  const name = place || destination.name
  const found = await findPlace(name, place ? country : destination.country)

  if (!found) throw wrongSearch(`${name} was not found on the map.`)

  return found
}

// Real hotels for what the AI asked, with the trip filling in what is missing.
// Only the place, the dates and these wishes are sent, nothing about the user.
// The stay can have other dates than asked for, see searchNearby.
export async function findHotels(request, { trip, currency: usual }) {
  const search = searchSchema.parse(request)
  const stay = getStay(search, trip)
  const place = await getPlace(search, trip)
  const currency = search.currency ?? usual
  const guests = Math.min(
    search.guests || (trip?.travelType === 'Solo' ? 1 : 2),
    MAX_GUESTS
  )
  const rooms = Math.min(
    search.rooms || Math.ceil(guests / 2),
    guests,
    MAX_ROOMS
  )
  const { minStars, minRating, maxPricePerNight } = search

  const wishes = {
    latitude: place.latitude,
    longitude: place.longitude,
    adults: guests,
    rooms,
    country: markets[currency],
    currency,
    language: currency === 'INR' ? 'EN_IN' : 'EN_US',
    ...(search.needs.length > 0 && {
      filters: Object.fromEntries(search.needs.map((need) => [need, true])),
    }),
    ...(minRating && { review_rating: { [`rating${minRating}0`]: true } }),
    ...(minStars > 1 && {
      hotel_rating: Object.fromEntries(
        [1, 2, 3, 4, 5]
          .filter((stars) => stars >= Math.min(minStars, 5))
          .map((stars) => [`${stars}star`, true])
      ),
    }),
    ...(maxPricePerNight > 0 && {
      price_range: { maxPrice: maxPricePerNight, budgetType: 'PRICE_PER_NIGHT' },
    }),
  }
  const searchDates = ({ start, end }) =>
    searchHotels({ ...wishes, arrival: start, departure: end })

  const { dates, list, compared } = await searchNearby({
    dates: { start: stay.checkIn, end: stay.checkOut },
    wantsNearby: search.nearbyDates,
    search: searchDates,
    searchOthers: async (dates) => {
      const options = await Promise.all(
        getOtherDates(dates).map(async (other) => ({
          dates: other,
          // One that fails is only one date less to choose from
          list: await searchDates(other).catch(() => null),
        }))
      )

      return options.filter((option) => option.list)
    },
    getPrice: (hotel) => toNumber(hotel.pricePerNight),
  })

  return {
    stay: {
      place: place.name,
      checkIn: dates.start,
      checkOut: dates.end,
      guests,
      rooms,
      currency,
    },
    hotels: list,
    asked: stay,
    dates,
    compared,
  }
}
