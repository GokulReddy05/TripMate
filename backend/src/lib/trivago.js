import { z } from 'zod'
import { HttpError } from '../middleware/errors.js'

// trivago's public server for AI tools. It needs no key.
const API_URL = 'https://mcp.trivago.com/mcp'
const TIMEOUT_MS = 20_000
// Prices change, so answers are only kept for a short time
const CACHE_MS = 10 * 60 * 1000
const MAX_CACHED = 200

const cache = new Map()

// Links and photos end up on the page, so they may only lead to trivago
const trivagoUrlSchema = z
  .url({ protocol: /^https$/, hostname: /(^|\.)trivago\.[a-z]{2,3}(\.[a-z]{2})?$/ })
  .max(3000)
const hotelSchema = z.object({
  accommodation_name: z.string().min(1).max(200),
  hotel_rating: z.number().catch(0),
  review_rating: z.string().max(10).catch(''),
  review_count: z.string().max(10).catch(''),
  distance: z.string().max(200).catch(''),
  top_amenities: z.string().max(300).catch(''),
  main_image: trivagoUrlSchema.nullable().catch(null),
  deals: z
    .array(
      z.object({
        advertiser: z.string().min(1).max(100),
        price_per_night: z.string().min(1).max(40),
        price_per_stay: z.string().max(40).catch(''),
        deal_url: trivagoUrlSchema,
        price_attributes: z.array(z.object({ id: z.string() })).catch([]),
      })
    )
    .min(1),
})

// Only the data. The answer also has texts that tell an AI what to do, and
// those must never reach ours.
function toHotel(data) {
  const { success, data: hotel } = hotelSchema.safeParse(data)

  if (!success) return []

  const [deal] = hotel.deals
  const has = (id) => deal.price_attributes.some((item) => item.id === id)

  return [
    {
      name: hotel.accommodation_name,
      stars: hotel.hotel_rating,
      rating: hotel.review_rating,
      reviews: hotel.review_count,
      distance: hotel.distance,
      amenities: hotel.top_amenities,
      image: hotel.main_image,
      site: deal.advertiser,
      pricePerNight: deal.price_per_night,
      pricePerStay: deal.price_per_stay,
      hasFreeCancellation: has('freeCancellation'),
      hasBreakfast: has('breakfastIncluded'),
      url: deal.deal_url,
    },
  ]
}

async function callTrivago(search) {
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
      params: { name: 'trivago-accommodation-radius-search', arguments: search },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`status ${response.status}`)

  const { result, error } = await response.json()

  if (error || !result || result.isError) throw new Error('search refused')

  // Without any hotels the list can be missing
  const found = result.structuredContent?.accommodations ?? []

  // Some hotels are listed twice. The first one is the better match.
  const byName = new Map()

  for (const hotel of found.flatMap(toHotel)) {
    if (!byName.has(hotel.name)) byName.set(hotel.name, hotel)
  }

  return [...byName.values()]
}

// Hotels with a price for these dates, best matches first
export async function searchHotels(search) {
  const key = JSON.stringify(search)
  const cached = cache.get(key)

  if (cached && cached.expiresAt > Date.now()) return cached.hotels

  let hotels

  try {
    hotels = await callTrivago(search)
  } catch (error) {
    console.error('trivago failed:', error.message)
    throw new HttpError(
      502,
      'hotels_failed',
      'The hotel search is not answering. Please try again later.'
    )
  }

  // Maps keep their order, so the first key is the oldest
  if (cache.size >= MAX_CACHED) cache.delete(cache.keys().next().value)
  cache.set(key, { hotels, expiresAt: Date.now() + CACHE_MS })

  return hotels
}
