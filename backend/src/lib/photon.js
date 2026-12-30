import { HttpError } from '../middleware/errors.js'

const API_URL = 'https://photon.komoot.io/api/'
const TIMEOUT_MS = 8_000
// Places people travel to, not streets or shops
const LAYERS = ['city', 'state', 'county', 'district', 'country', 'other']

// The same place search the trip planner uses. Returns { name, country,
// longitude, latitude }, or null when the place isn't on the map.
export async function findPlace(name, country) {
  const url = new URL(API_URL)

  url.search = new URLSearchParams([
    ['q', [name, country].filter(Boolean).join(', ')],
    ['limit', '1'],
    ['lang', 'en'],
    ...LAYERS.map((layer) => ['layer', layer]),
  ])

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })

    if (!response.ok) throw new Error(`status ${response.status}`)

    const [place] = (await response.json()).features

    if (!place) return null

    const [longitude, latitude] = place.geometry.coordinates

    return {
      // Local names can differ, such as Udhagamandalam for Ooty
      name,
      country: place.properties.country ?? country,
      longitude,
      latitude,
    }
  } catch (error) {
    console.error('Photon failed:', error.message)
    throw new HttpError(
      502,
      'place_search_failed',
      'The place search is not answering. Please try again later.'
    )
  }
}
