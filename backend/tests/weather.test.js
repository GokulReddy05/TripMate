import assert from 'node:assert/strict'
import { after, afterEach, before, test } from 'node:test'
import { createTestUser, startServer } from './helpers.js'

const MS_PER_DAY = 24 * 60 * 60 * 1000
const dayFromNow = (days) =>
  new Date(Date.now() + days * MS_PER_DAY).toISOString().slice(0, 10)

const realFetch = globalThis.fetch
let api
let user
let calls

before(async () => {
  api = await startServer()
  user = await createTestUser()
})

afterEach(() => {
  globalThis.fetch = realFetch
})

after(async () => {
  await user?.remove()
  await api.stop()
})

// Open-Meteo itself is replaced by a stand-in
function useWeather(values, status = 200) {
  calls = []
  globalThis.fetch = async (url, options) => {
    const { hostname, searchParams } = new URL(url)
    if (!hostname.endsWith('open-meteo.com')) return realFetch(url, options)

    calls.push(new URL(url))
    const start = Date.parse(searchParams.get('start_date'))
    const end = Date.parse(searchParams.get('end_date'))
    const time = []
    for (let day = start; day <= end; day += MS_PER_DAY) {
      time.push(new Date(day).toISOString().slice(0, 10))
    }

    const daily = { time }
    for (const field of searchParams.get('daily').split(',')) {
      daily[field] = time.map(() => values[field] ?? null)
    }
    return Response.json({ daily }, { status })
  }
}

// Every test uses its own place, because answers are kept for an hour
async function getWeather(startDate, endDate, latitude, account = user) {
  const cookie = `tripmate_access=${user.session.accessToken}`
  const { body } = await api.request('POST', '/api/trips', {
    cookie,
    body: {
      journeyName: 'Weather',
      travelType: 'Solo',
      destination: { name: 'Somewhere', latitude, longitude: latitude && 8 },
      startDate,
      endDate,
    },
  })

  return api.request('GET', `/api/trips/${body.trip.id}/weather`, {
    cookie: `tripmate_access=${account.session.accessToken}`,
  })
}

test('a trip soon gets the forecast, asked for only once', async () => {
  useWeather({
    weather_code: 73,
    temperature_2m_max: 1.6,
    temperature_2m_min: -4.4,
    precipitation_probability_max: 80,
  })
  const res = await getWeather(dayFromNow(2), dayFromNow(3), 46)

  assert.equal(res.status, 200)
  assert.deepEqual(res.body.days[0], {
    date: dayFromNow(2),
    kind: 'forecast',
    condition: 'snow',
    high: 2,
    low: -4,
    rainChance: 80,
  })
  assert.equal(res.body.days.length, 2)

  await getWeather(dayFromNow(2), dayFromNow(3), 46)
  assert.equal(calls.length, 1)
})

test('rain on a day below freezing is shown as snow', async () => {
  useWeather({
    weather_code: 51,
    temperature_2m_max: -2.4,
    temperature_2m_min: -6,
  })
  const res = await getWeather(dayFromNow(2), dayFromNow(2), 45)

  assert.equal(res.body.days[0].condition, 'snow')
})

test('a later trip gets what is usual, from five past years', async () => {
  useWeather({
    temperature_2m_max: 20,
    temperature_2m_min: 10,
    precipitation_sum: 0,
    snowfall_sum: 0,
    cloud_cover_mean: 20,
  })
  const res = await getWeather(dayFromNow(100), dayFromNow(101), 47)

  assert.deepEqual(
    res.body.days.map(({ kind, condition, high, low, rainChance }) => [
      kind,
      condition,
      high,
      low,
      rainChance,
    ]),
    [
      ['usual', 'sunny', 20, 10, 0],
      ['usual', 'sunny', 20, 10, 0],
    ]
  )
  assert.equal(calls.length, 5)
  for (const call of calls) {
    assert.equal(call.hostname, 'archive-api.open-meteo.com')
    assert.ok(call.searchParams.get('end_date') < dayFromNow(0))
  }
})

test('a trip can have past days, a forecast and usual weather', async () => {
  useWeather({
    weather_code: 0,
    temperature_2m_max: 5,
    temperature_2m_min: 1,
    precipitation_sum: 3,
    snowfall_sum: 0,
    cloud_cover_mean: 90,
  })
  const res = await getWeather(dayFromNow(-1), dayFromNow(20), 48)
  const kinds = res.body.days.map((day) => day.kind)

  assert.equal(kinds.length, 22)
  assert.equal(kinds[0], 'past')
  assert.equal(kinds[1], 'forecast')
  assert.equal(kinds.at(-1), 'usual')
  assert.equal(res.body.days.at(-1).condition, 'rain')
})

test('problems are handled, and other users are refused', async () => {
  useWeather({}, 500)
  const failed = await getWeather(dayFromNow(1), dayFromNow(1), 49)
  assert.equal(failed.status, 502)
  assert.equal(failed.body.error.code, 'weather_failed')

  // No position known, so nothing to look up
  const unknown = await getWeather(dayFromNow(1), dayFromNow(1), null)
  assert.deepEqual(unknown.body.days, [])

  const other = await createTestUser()
  try {
    const res = await getWeather(dayFromNow(1), dayFromNow(1), 50, other)
    assert.equal(res.status, 404)
  } finally {
    await other.remove()
  }
})
