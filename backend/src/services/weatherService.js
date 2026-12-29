import { getArchive, getForecast } from '../lib/openMeteo.js'
import { getTrip } from './tripService.js'

const MS_PER_DAY = 24 * 60 * 60 * 1000
const FORECAST_DAYS = 14
// Recent days are still in the forecast service, older ones in the archive
const RECENT_DAYS = 60
const PAST_YEARS = 5
// Days before and after that count towards what is usual for a date
const WINDOW = 3

const toMs = (date) => Date.parse(`${date}T00:00:00Z`)
const toText = (ms) => new Date(ms).toISOString().slice(0, 10)
const addDays = (date, days) => toText(toMs(date) + days * MS_PER_DAY)

const average = (values) =>
  values.reduce((total, value) => total + value, 0) / values.length

// The weather codes are from the WMO standard. They cover a wider area than
// the temperature does, so in the mountains rain can be reported on a day that
// never gets above freezing.
function toCondition(code, high) {
  if (code <= 1) return 'sunny'
  if (code <= 3) return 'cloudy'
  if (code <= 48) return 'fog'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if (code >= 95) return 'storm'

  return high <= 0 ? 'snow' : 'rain'
}

function getDates({ startDate, endDate }) {
  const length = (toMs(endDate) - toMs(startDate)) / MS_PER_DAY + 1

  return Array.from({ length }, (_, index) => addDays(startDate, index))
}

// Forecasts, and what the weather was on days that have passed
async function getKnownWeather(source, place, dates, today) {
  const isForecast = source === getForecast
  const days = await source({
    ...place,
    start: dates[0],
    end: dates.at(-1),
    fields: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      ...(isForecast ? ['precipitation_probability_max'] : []),
    ],
  })

  return days
    .filter((day) => day.temperature_2m_max !== null && day.weather_code !== null)
    .map((day) => ({
      date: day.date,
      kind: day.date < today ? 'past' : 'forecast',
      condition: toCondition(day.weather_code, day.temperature_2m_max),
      high: Math.round(day.temperature_2m_max),
      low: Math.round(day.temperature_2m_min),
      rainChance:
        day.date < today ? null : (day.precipitation_probability_max ?? null),
    }))
}

// Too far ahead for a forecast: what these dates were like in past years
async function getUsualWeather(place, dates, today) {
  const firstYear = Number(dates[0].slice(0, 4))

  // Shifting by whole years keeps trips over New Year in one piece. Date.UTC
  // turns 29 February into 1 March when a year has no such day.
  const shift = (date, year) =>
    toText(
      Date.UTC(
        year + Number(date.slice(0, 4)) - firstYear,
        Number(date.slice(5, 7)) - 1,
        Number(date.slice(8, 10))
      )
    )

  // The newest years whose days are all in the archive, which is a week behind
  let newest = firstYear - 1
  const lastDay = (year) => addDays(shift(dates.at(-1), year), WINDOW + 7)
  while (lastDay(newest) >= today) newest -= 1
  const years = Array.from({ length: PAST_YEARS }, (_, i) => newest - i)

  const past = await Promise.all(
    years.map(async (year) => {
      const days = await getArchive({
        ...place,
        start: addDays(shift(dates[0], year), -WINDOW),
        end: addDays(shift(dates.at(-1), year), WINDOW),
        fields: [
          'temperature_2m_max',
          'temperature_2m_min',
          'precipitation_sum',
          'snowfall_sum',
          'cloud_cover_mean',
        ],
      })

      return { year, days }
    })
  )

  return dates.flatMap((date) => {
    const samples = past.flatMap(({ year, days }) => {
      const middle = toMs(shift(date, year))

      return days.filter(
        (day) =>
          Math.abs(toMs(day.date) - middle) <= WINDOW * MS_PER_DAY &&
          day.temperature_2m_max !== null
      )
    })

    if (samples.length === 0) return []

    const share = (matches) => samples.filter(matches).length / samples.length
    const wet = share((day) => day.precipitation_sum >= 1)
    const snowy = share((day) => day.snowfall_sum >= 1)
    const clouds = average(samples.map((day) => day.cloud_cover_mean ?? 50))

    let condition = clouds < 50 ? 'sunny' : 'cloudy'
    if (wet >= 0.5) condition = snowy >= wet / 2 ? 'snow' : 'rain'

    return {
      date,
      kind: 'usual',
      condition,
      high: Math.round(average(samples.map((day) => day.temperature_2m_max))),
      low: Math.round(average(samples.map((day) => day.temperature_2m_min))),
      rainChance: Math.round(wet * 100),
    }
  })
}

// One entry per day of the trip: { date, kind, condition, high, low,
// rainChance }. Days without data are left out.
export async function getTripWeather(userId, tripId) {
  const trip = await getTrip(userId, tripId)
  const { latitude, longitude } = trip.destination

  if (latitude === null || longitude === null) return []

  const place = { latitude, longitude }
  const today = toText(Date.now())
  const recentFrom = addDays(today, -RECENT_DAYS)
  const forecastTo = addDays(today, FORECAST_DAYS)
  const dates = getDates(trip)
  const old = dates.filter((date) => date < recentFrom)
  const known = dates.filter((date) => date >= recentFrom && date <= forecastTo)
  const later = dates.filter((date) => date > forecastTo)

  const parts = await Promise.all([
    old.length > 0 ? getKnownWeather(getArchive, place, old, today) : [],
    known.length > 0 ? getKnownWeather(getForecast, place, known, today) : [],
    later.length > 0 ? getUsualWeather(place, later, today) : [],
  ])

  return parts.flat()
}
