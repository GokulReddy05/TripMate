import { HttpError } from '../middleware/errors.js'

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive'
const TIMEOUT_MS = 10_000
const ONE_HOUR = 60 * 60 * 1000
const MAX_CACHED = 500

// Answers are shared by everyone going to the same place, which keeps us well
// inside the free limit
const cache = new Map()

// The only place that calls Open-Meteo. Returns one object per day, such as
// { date, temperature_2m_max }.
async function getDays(baseUrl, { latitude, longitude, start, end, fields }) {
  const url = new URL(baseUrl)

  url.search = new URLSearchParams({
    // About 1 km, which is as exact as the weather gets
    latitude: latitude.toFixed(2),
    longitude: longitude.toFixed(2),
    start_date: start,
    end_date: end,
    daily: fields.join(','),
    timezone: 'auto',
  })

  const cached = cache.get(url.href)

  if (cached && cached.expiresAt > Date.now()) return cached.days

  let daily

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const body = await response.json()

    if (!response.ok) throw new Error(body.reason ?? response.status)

    daily = body.daily
  } catch (error) {
    console.error('Open-Meteo failed:', error.message)
    throw new HttpError(
      502,
      'weather_failed',
      'The weather could not be loaded. Please try again later.'
    )
  }

  const days = daily.time.map((date, index) => ({
    date,
    ...Object.fromEntries(fields.map((field) => [field, daily[field][index]])),
  }))

  // Maps keep their order, so the first key is the oldest
  if (cache.size >= MAX_CACHED) cache.delete(cache.keys().next().value)
  cache.set(url.href, { days, expiresAt: Date.now() + ONE_HOUR })

  return days
}

export function getForecast(request) {
  return getDays(FORECAST_URL, request)
}

export function getArchive(request) {
  return getDays(ARCHIVE_URL, request)
}
