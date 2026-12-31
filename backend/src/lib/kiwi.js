import { setTimeout as wait } from 'node:timers/promises'
import { z } from 'zod'
import { env } from '../config/env.js'
import { HttpError } from '../middleware/errors.js'

// Kiwi.com's public server for AI tools. It needs no key.
const API_URL = 'https://mcp.kiwi.com/'
const TIMEOUT_MS = 20_000
// It refuses many searches at random, but quickly, so those are tried again
const MAX_TRIES = 6
const PAUSE_MS = env.NODE_ENV === 'test' ? 5 : 1_200
// Prices change, so answers are only kept for a short time
const CACHE_MS = 10 * 60 * 1000
const MAX_CACHED = 200

const MS_PER_DAY = 24 * 60 * 60 * 1000

const cache = new Map()

const placeSchema = z.string().max(100).catch('')
const codeSchema = z.string().regex(/^[A-Z]{3}$/)
const localTimeSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/)
const legSchema = z.object({
  departureTime: localTimeSchema,
  arrivalTime: localTimeSchema,
  durationSeconds: z.number().positive(),
  stops: z.number().int().min(0),
  route: z.array(codeSchema).min(2),
  segments: z
    .array(
      z.object({
        fromCity: placeSchema,
        fromCountry: placeSchema,
        toCity: placeSchema,
        toCountry: placeSchema,
        // Empty codes only mean that there is no logo
        carrier: z
          .string()
          .regex(/^[A-Z0-9]{2}$/)
          .catch(''),
        carrierName: z.string().min(1).max(100),
      })
    )
    .min(1),
})
const flightSchema = z.object({
  price: z.number().positive(),
  // The link ends up on the page, so it may only lead to Kiwi.com
  bookingUrl: z
    .url({ protocol: /^https$/, hostname: /^(www\.)?kiwi\.com$/ })
    .max(3000),
  baggage: z.object({ checkedBag: z.number() }).catch({ checkedBag: 0 }),
  outbound: legSchema,
  inbound: legSchema.nullish(),
})

// Calendar days between two local times
function countDaysLater(departure, arrival) {
  const toDay = (time) => Date.parse(time.slice(0, 10))

  return (toDay(arrival) - toDay(departure)) / MS_PER_DAY
}

function toLeg({ segments, route, ...leg }) {
  const [first] = segments
  const last = segments.at(-1)

  return {
    from: { code: route[0], city: first.fromCity, country: first.fromCountry },
    to: { code: route.at(-1), city: last.toCity, country: last.toCountry },
    // Local times, such as 2027-02-10T21:15
    departure: leg.departureTime.slice(0, 16),
    arrival: leg.arrivalTime.slice(0, 16),
    // 1 when it lands the day after it leaves
    daysLater: countDaysLater(leg.departureTime, leg.arrivalTime),
    minutes: Math.round(leg.durationSeconds / 60),
    stops: leg.stops,
    via: route.slice(1, -1),
    airlines: segments
      .map(({ carrier, carrierName }) => ({ code: carrier, name: carrierName }))
      .filter(
        ({ name }, index, all) =>
          all.findIndex((airline) => airline.name === name) === index
      ),
  }
}

// Only the data, never texts that tell an AI what to do
function toFlight(data) {
  const { success, data: flight } = flightSchema.safeParse(data)

  if (!success) return []

  return [
    {
      // For all passengers together
      price: flight.price,
      checkedBags: flight.baggage.checkedBag,
      outbound: toLeg(flight.outbound),
      inbound: flight.inbound ? toLeg(flight.inbound) : null,
      url: flight.bookingUrl,
    },
  ]
}

class RefusedError extends Error {}

async function callKiwi(search) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: 'search-flight', arguments: search },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`status ${response.status}`)

  // The answer is plain JSON, or JSON inside an event
  const text = await response.text()
  const event = text.split('\n').find((line) => line.startsWith('data:'))
  const { result, error } = JSON.parse(event ? event.slice(5) : text)

  if (error || !result || result.isError) throw new Error('search refused')

  const { itineraries, error: problem } = result.structuredContent ?? {}

  // A refused search looks like zero flights, with an error beside them
  if (problem) throw new RefusedError(problem)

  return (itineraries ?? []).flatMap(toFlight)
}

async function askUntilAnswered(search) {
  for (let tries = 1; ; tries += 1) {
    try {
      return await callKiwi(search)
    } catch (error) {
      if (!(error instanceof RefusedError) || tries === MAX_TRIES) throw error
    }

    await wait(PAUSE_MS)
  }
}

// Flights with a price for these dates
export async function searchFlights(search) {
  const key = JSON.stringify(search)
  const cached = cache.get(key)

  if (cached && cached.expiresAt > Date.now()) return cached.flights

  let flights

  try {
    flights = await askUntilAnswered(search)
  } catch (error) {
    console.error('Kiwi.com failed:', error.message)
    throw new HttpError(
      502,
      'flights_failed',
      'The flight search is not answering. Please try again later.'
    )
  }

  // Maps keep their order, so the first key is the oldest
  if (cache.size >= MAX_CACHED) cache.delete(cache.keys().next().value)
  cache.set(key, { flights, expiresAt: Date.now() + CACHE_MS })

  return flights
}
