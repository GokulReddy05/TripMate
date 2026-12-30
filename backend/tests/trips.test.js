import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createTestUser, startServer } from './helpers.js'

const { prisma } = await import('../src/lib/prisma.js')

const trip = {
  journeyName: 'Kyoto Getaway',
  travelType: 'Couple',
  destination: {
    name: 'Kyoto',
    country: 'Japan',
    longitude: 135.77,
    latitude: 35.01,
  },
  startDate: '2027-01-22',
  endDate: '2027-01-24',
  cover: 'https://example.com/kyoto.jpg',
  days: [
    {
      date: '2027-01-22',
      activities: [
        { category: 'Food', title: 'Ramen', time: '19:00', notes: 'Book' },
        { category: 'Cafe', title: 'Matcha', time: '', notes: '' },
      ],
    },
    { date: '2027-01-23', activities: [] },
  ],
}

let api
let asha
let ravi

before(async () => {
  api = await startServer()
  ;[asha, ravi] = await Promise.all([createTestUser(), createTestUser()])
})

after(async () => {
  await Promise.all([asha?.remove(), ravi?.remove()])
  await api.stop()
})

function call(user, method, path, body) {
  const cookie = `tripmate_access=${user.session.accessToken}`

  return api.request(method, `/api${path}`, { body, cookie })
}

async function createTrip(user, changes) {
  const res = await call(user, 'POST', '/trips', { ...trip, ...changes })
  assert.equal(res.status, 201)

  return res.body.trip
}

// The saved trip without the ids and dates the server adds
function withoutIds({ id, createdAt, checklist, days, ...rest }) {
  assert.ok(id && createdAt && checklist)

  return {
    ...rest,
    days: days.map(({ date, activities }) => ({
      date,
      activities: activities.map((activity) => {
        const { category, title, time, notes } = activity
        return { category, title, time, notes }
      }),
    })),
  }
}

test('a saved trip comes back exactly as it was sent', async () => {
  const saved = await createTrip(asha)
  const res = await call(asha, 'GET', `/trips/${saved.id}`)

  assert.deepEqual(withoutIds(res.body.trip), trip)
  assert.equal(res.body.trip.checklist.length, 6)
  assert.deepEqual((await call(asha, 'GET', '/trips')).body.trips, [
    res.body.trip,
  ])
})

test('updating replaces the days and keeps the checklist', async () => {
  const saved = await createTrip(asha)
  const items = [
    { label: 'Tickets', isDone: true },
    { label: 'Adapter', isDone: false },
  ]
  const list = await call(asha, 'PUT', `/trips/${saved.id}/checklist`, {
    items,
  })
  assert.deepEqual(
    list.body.checklist.map(({ label, isDone }) => ({ label, isDone })),
    items
  )

  const changed = {
    ...trip,
    journeyName: 'Osaka',
    endDate: '2027-01-22',
    days: [{ date: '2027-01-22', activities: [] }],
  }
  const res = await call(asha, 'PUT', `/trips/${saved.id}`, changed)

  assert.equal(res.status, 200)
  assert.deepEqual(withoutIds(res.body.trip), changed)
  assert.deepEqual(res.body.trip.checklist, list.body.checklist)
  assert.equal(res.body.trip.createdAt, saved.createdAt)
  assert.equal(await prisma.day.count({ where: { tripId: saved.id } }), 1)
})

test('a new trip can bring its own checklist', async () => {
  const checklist = [{ label: 'Rail pass', isDone: true }]
  const saved = await createTrip(asha, { checklist })

  assert.deepEqual(
    saved.checklist.map(({ label, isDone }) => ({ label, isDone })),
    checklist
  )
  assert.deepEqual((await createTrip(asha, { checklist: [] })).checklist, [])
})

test("a user can't see or change another user's trip", async () => {
  const saved = await createTrip(asha)
  const path = `/trips/${saved.id}`
  const attempts = [
    ['GET', path],
    ['PUT', path, { ...trip, journeyName: 'Stolen' }],
    ['DELETE', path],
    ['PUT', `${path}/checklist`, { items: [] }],
  ]

  for (const [method, url, body] of attempts) {
    const res = await call(ravi, method, url, body)

    assert.equal(res.status, 404, `${method} ${url}`)
    assert.equal(res.body.error.code, 'trip_not_found')
  }

  assert.deepEqual((await call(ravi, 'GET', '/trips')).body.trips, [])
  assert.deepEqual((await call(asha, 'GET', path)).body.trip, saved)
})

test('two saves at once leave one complete version', async () => {
  const saved = await createTrip(asha)
  const versions = ['First', 'Second'].map((name) => ({
    ...trip,
    journeyName: name,
    days: trip.days.map((day) => ({
      ...day,
      activities: [{ category: 'Other', title: name, time: '', notes: '' }],
    })),
  }))
  const results = await Promise.all(
    versions.map((body) => call(asha, 'PUT', `/trips/${saved.id}`, body))
  )
  assert.deepEqual(
    results.map((res) => res.status),
    [200, 200]
  )

  const final = (await call(asha, 'GET', `/trips/${saved.id}`)).body.trip
  assert.deepEqual(
    withoutIds(final),
    versions.find((version) => version.journeyName === final.journeyName)
  )
})

test('deleting a trip removes it', async () => {
  const saved = await createTrip(asha)

  assert.equal((await call(asha, 'DELETE', `/trips/${saved.id}`)).status, 204)
  assert.equal((await call(asha, 'GET', `/trips/${saved.id}`)).status, 404)
  assert.equal((await call(asha, 'DELETE', `/trips/${saved.id}`)).status, 404)
})

test('there is a limit on saved trips', async () => {
  await prisma.trip.createMany({
    data: Array.from({ length: 100 }, () => ({
      userId: ravi.id,
      journeyName: 'Many',
      travelType: 'Solo',
      placeName: 'Goa',
      startDate: new Date('2027-01-01'),
      endDate: new Date('2027-01-02'),
    })),
  })
  const res = await call(ravi, 'POST', '/trips', trip)

  assert.equal(res.status, 409)
  assert.equal(res.body.error.code, 'too_many_trips')
})

test('profile changes and saved places are kept', async () => {
  const changes = { name: 'Asha', homeCity: 'Hyderabad', timeFormat: '12h' }
  await call(asha, 'PATCH', '/profile', changes)

  // Saving the same place twice is fine
  for (const place of ['kyoto', 'kyoto', 'bali']) {
    const path = `/profile/saved-places/${place}`
    assert.equal((await call(asha, 'PUT', path)).status, 204)
  }
  await call(asha, 'DELETE', '/profile/saved-places/bali')

  const { joinedAt, ...profile } = (await call(asha, 'GET', '/profile')).body
    .profile
  assert.ok(joinedAt)
  assert.deepEqual(profile, {
    ...changes,
    about: '',
    travelType: 'Couple',
    nationality: '',
    gender: '',
    passportEnding: '',
    currency: '',
    timeZone: '',
    notifyTrips: true,
    notifyDocuments: true,
    notifyToDos: true,
    savedPlaces: ['kyoto'],
  })
})

test('deleting all data keeps the account and other users', async () => {
  await createTrip(asha)
  const before = await prisma.trip.count({ where: { userId: ravi.id } })

  assert.equal((await call(asha, 'DELETE', '/profile/data')).status, 204)
  assert.deepEqual((await call(asha, 'GET', '/trips')).body.trips, [])

  const { profile } = (await call(asha, 'GET', '/profile')).body
  assert.equal(profile.homeCity, '')
  assert.deepEqual(profile.savedPlaces, [])
  assert.equal(await prisma.trip.count({ where: { userId: ravi.id } }), before)
})
