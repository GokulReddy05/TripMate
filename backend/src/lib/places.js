import { HttpError } from '../middleware/errors.js'

const PHOTON_URL = 'https://photon.komoot.io/api/'
const OPEN_METEO_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const TIMEOUT_MS = 3_000
// Places people travel to, not streets or shops
const LAYERS = ['city', 'state', 'county', 'district', 'country', 'other']
const SHORT_NAMES = {
  uk: 'united kingdom',
  usa: 'united states',
  us: 'united states',
  uae: 'united arab emirates',
}

async function getJson(url, params) {
  const response = await fetch(`${url}?${new URLSearchParams(params)}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`status ${response.status}`)

  return response.json()
}

// The same search the trip planner uses, which also knows sights and regions
async function askPhoton(name, country) {
  const { features } = await getJson(PHOTON_URL, [
    ['q', [name, country].filter(Boolean).join(', ')],
    ['limit', '1'],
    ['lang', 'en'],
    ...LAYERS.map((layer) => ['layer', layer]),
  ])
  const [place] = features

  if (!place) return null

  const [longitude, latitude] = place.geometry.coordinates

  return { country: place.properties.country, longitude, latitude }
}

// Only knows the names of places, so the country is compared here
async function askOpenMeteo(name, country) {
  const [place, ...rest] = name.split(',').map((part) => part.trim())
  const { results = [] } = await getJson(OPEN_METEO_URL, {
    name: place,
    count: '10',
    language: 'en',
  })
  const lower = (country || rest.at(-1) || '').toLowerCase()
  const wanted = SHORT_NAMES[lower] ?? lower

  return (
    results.find((result) =>
      wanted ? result.country?.toLowerCase() === wanted : true
    ) ?? null
  )
}

// Returns { name, country, longitude, latitude }, or null when the place isn't
// on the map. The second service is for when the first is not answering.
export async function findPlace(name, country) {
  for (const [service, ask] of [
    ['Photon', askPhoton],
    ['Open-Meteo places', askOpenMeteo],
  ]) {
    try {
      const place = await ask(name, country)

      return (
        place && {
          // Local names can differ, such as Udhagamandalam for Ooty
          name,
          country: place.country ?? country,
          longitude: place.longitude,
          latitude: place.latitude,
        }
      )
    } catch (error) {
      console.error(`${service} failed:`, error.message)
    }
  }

  throw new HttpError(
    502,
    'place_search_failed',
    'The map that finds places is not answering. Please try again later.'
  )
}
