import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { SignJWT } from 'jose'
import { createTestUser, startServer } from './helpers.js'

const { env } = await import('../src/config/env.js')

const TRIP_ID = '01941f29-7c00-7000-8000-000000000000'
const trip = {
  journeyName: 'Kyoto Getaway',
  travelType: 'Couple',
  destination: { name: 'Kyoto', country: 'Japan' },
  startDate: '2027-01-22',
  endDate: '2027-01-24',
  days: [
    {
      date: '2027-01-22',
      activities: [{ category: 'Cafe', title: 'Matcha', time: '11:00' }],
    },
  ],
}
const privateRoutes = [
  ['GET', '/api/auth/me'],
  ['GET', '/api/profile'],
  ['PATCH', '/api/profile', { homeCity: 'Hyderabad' }],
  ['GET', '/api/trips'],
  ['POST', '/api/trips', trip],
  ['GET', `/api/trips/${TRIP_ID}`],
  ['PUT', `/api/trips/${TRIP_ID}`, trip],
  ['DELETE', `/api/trips/${TRIP_ID}`],
  ['PUT', `/api/trips/${TRIP_ID}/checklist`, { items: [] }],
  ['GET', `/api/trips/${TRIP_ID}/weather`],
  ['GET', `/api/trips/${TRIP_ID}/notes`],
  ['POST', `/api/trips/${TRIP_ID}/notes`, { notes: [] }],
  ['POST', `/api/trips/${TRIP_ID}/notes/suggestions`],
  ['PATCH', `/api/trips/${TRIP_ID}/notes/${TRIP_ID}`, { isDone: true }],
  ['DELETE', `/api/trips/${TRIP_ID}/notes/${TRIP_ID}`],
  ['GET', `/api/trips/${TRIP_ID}/documents`],
  ['POST', `/api/trips/${TRIP_ID}/documents`],
  ['GET', `/api/trips/${TRIP_ID}/documents/${TRIP_ID}/file`],
  ['DELETE', `/api/trips/${TRIP_ID}/documents/${TRIP_ID}`],
  ['PUT', '/api/profile/saved-places/kyoto'],
  ['DELETE', '/api/profile/saved-places/kyoto'],
  ['DELETE', '/api/profile/data'],
]

let api
let user
let cookie

before(async () => {
  api = await startServer()
  user = await createTestUser()
  cookie = `tripmate_access=${user.session.accessToken}`
})

after(async () => {
  await user?.remove()
  await api.stop()
})

test('private routes refuse logged-out users', async () => {
  for (const [method, path, body] of privateRoutes) {
    const res = await api.request(method, path, { body })

    assert.equal(res.status, 401, `${method} ${path}`)
    assert.equal(res.body.error.code, 'login_required')
  }
})

test('forged, expired and broken tokens are refused and cleared', async () => {
  const [header, payload, signature] = user.session.accessToken.split('.')
  const claims = JSON.parse(Buffer.from(payload, 'base64url'))
  const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString('base64url')
  const forged = encode({ ...claims, sub: TRIP_ID })
  const sign = (key, exp) =>
    new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer('tripmate')
      .setSubject(user.id)
      .setExpirationTime(exp)
      .sign(new TextEncoder().encode(key))
  const tokens = [
    'nonsense',
    await sign('some other secret that is long enough', '1h'),
    await sign(env.JWT_SECRET, new Date(Date.now() - 1000)),
    `${header}.${forged}.${signature}`,
    `${encode({ alg: 'none', typ: 'JWT' })}.${forged}.`,
  ]

  for (const token of tokens) {
    const res = await api.request('GET', '/api/trips', {
      cookie: `tripmate_access=${token}`,
    })

    assert.equal(res.status, 401)
    assert.ok(res.cookies.some((c) => c.startsWith('tripmate_access=;')))
  }
})

test('an expired login renews itself with safe cookies', async () => {
  const res = await api.request('GET', '/api/trips', {
    cookie: `tripmate_refresh=${user.session.refreshToken}`,
  })

  assert.equal(res.status, 200)
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.equal(res.cookies.length, 1)
  for (const value of res.cookies) {
    assert.match(value, /HttpOnly/)
    assert.match(value, /SameSite=Lax/)
  }
})

test('a made-up refresh token is refused', async () => {
  const res = await api.request('GET', '/api/trips', {
    cookie: 'tripmate_refresh=madeup',
  })

  assert.equal(res.status, 401)
})

test('bad trip data is refused with the field at fault', async () => {
  const day = trip.days[0]
  const cases = [
    [{ ...trip, journeyName: ' ' }, 'journeyName'],
    [{ ...trip, travelType: 'Pirates' }, 'travelType'],
    [{ ...trip, endDate: '2027-01-21' }, 'endDate'],
    [{ ...trip, endDate: '2027-12-31' }, 'endDate'],
    [{ ...trip, startDate: '2027-02-30' }, 'startDate'],
    [{ ...trip, days: [{ ...day, date: '2027-03-01' }] }, 'days.0.date'],
    [{ ...trip, days: [day, day] }, 'days.1.date'],
    [{ ...trip, cover: 'javascript:alert(1)' }, 'cover'],
    [{ ...trip, userId: TRIP_ID }, ''],
  ]

  for (const [body, field] of cases) {
    const res = await api.request('POST', '/api/trips', { body, cookie })

    assert.equal(res.status, 400)
    assert.ok(
      res.body.error.details.some((detail) => detail.field === field),
      `expected ${field}, got ${JSON.stringify(res.body.error.details)}`
    )
  }
})

test('bad trip links, profiles and signups are refused', async () => {
  const cases = [
    ['GET', '/api/trips/123'],
    ['PATCH', '/api/profile', {}],
    ['PATCH', '/api/profile', { timeFormat: '25h' }],
    ['PATCH', '/api/profile', { email: 'other@example.com' }],
    ['PUT', '/api/profile/saved-places/No%20Place'],
    [
      'PUT',
      `/api/trips/${TRIP_ID}/checklist`,
      { items: [{ label: ' ', isDone: false }] },
    ],
    ['POST', '/api/auth/signup', { name: 'A', email: 'a@b.co', password: 'short' }],
    ['POST', '/api/auth/login', { email: 'nope', password: 'x' }],
    ['POST', '/api/auth/login'],
  ]

  for (const [method, path, body] of cases) {
    const res = await api.request(method, path, { body, cookie })

    assert.equal(res.status, 400, `${method} ${path}`)
    assert.equal(res.body.error.code, 'invalid_data')
  }
})
