import assert from 'node:assert/strict'
import { after, afterEach, before, test } from 'node:test'
import { createTestUser, startServer } from './helpers.js'

const { prisma } = await import('../src/lib/prisma.js')

const realFetch = globalThis.fetch
let api
let asha
let ravi
let tripId
let sent

before(async () => {
  api = await startServer()
  ;[asha, ravi] = await Promise.all([createTestUser(), createTestUser()])
  const res = await call(asha, 'POST', '/trips', {
    journeyName: 'Alps',
    travelType: 'Couple',
    destination: { name: 'Grindelwald', country: 'Switzerland' },
    startDate: '2027-01-08',
    endDate: '2027-01-11',
    days: [
      {
        date: '2027-01-08',
        activities: [
          { category: 'Activity', title: 'Cliff Walk', notes: 'Booking 4471' },
        ],
      },
    ],
  })
  tripId = res.body.trip.id
})

afterEach(() => {
  globalThis.fetch = realFetch
})

after(async () => {
  await Promise.all([asha?.remove(), ravi?.remove()])
  await api.stop()
})

function call(user, method, path, body) {
  const cookie = `tripmate_access=${user.session.accessToken}`

  return api.request(method, `/api${path}`, { body, cookie })
}

const notesPath = (rest = '') => `/trips/${tripId}/notes${rest}`
const list = async () => (await call(asha, 'GET', notesPath())).body.notes
const add = (user, ...notes) => call(user, 'POST', notesPath(), { notes })

function answerWith(answer) {
  globalThis.fetch = async (url, options) => {
    if (!String(url).startsWith('https://generativelanguage')) {
      return realFetch(url, options)
    }

    sent = options.body
    const text = JSON.stringify(answer)
    return Response.json({
      status: 'completed',
      steps: [{ type: 'model_output', content: [{ type: 'text', text }] }],
    })
  }
}

test('notes can be added, ticked off and removed', async () => {
  const res = await add(
    asha,
    { kind: 'todo', text: '  Call the hotel ' },
    { kind: 'take', text: 'Gloves', isFromAi: true }
  )
  const [hotel, gloves] = res.body.notes

  assert.equal(res.status, 201)
  assert.equal(hotel.text, 'Call the hotel')
  assert.equal(hotel.isFromAi, false)

  const path = notesPath(`/${hotel.id}`)
  assert.equal((await call(asha, 'PATCH', path, { isDone: true })).status, 204)
  assert.equal((await list()).find(({ id }) => id === hotel.id).isDone, true)
  await call(asha, 'DELETE', path)
  assert.deepEqual(await list(), [gloves])
})

test('wrong notes are refused', async () => {
  for (const note of [
    { kind: 'other', text: 'Hi' },
    { kind: 'todo', text: '  ' },
    { kind: 'todo', text: 'a'.repeat(301) },
  ]) {
    assert.equal((await add(asha, note)).status, 400)
  }

  assert.equal((await add(asha)).status, 400)
})

test("nobody can reach another user's notes", async () => {
  const [note] = await list()
  const path = notesPath(`/${note.id}`)
  const results = await Promise.all([
    call(ravi, 'GET', notesPath()),
    add(ravi, { kind: 'todo', text: 'Hello' }),
    call(ravi, 'PATCH', path, { isDone: true }),
    call(ravi, 'DELETE', path),
    call(ravi, 'POST', notesPath('/suggestions')),
  ])

  assert.deepEqual(
    results.map(({ status }) => status),
    [404, 404, 404, 404, 404]
  )
  assert.deepEqual(await list(), [note])
})

test('the AI suggests notes without seeing private ones', async () => {
  await add(asha, { kind: 'todo', text: 'Tell nobody about the ring' })
  answerWith({
    notes: [
      { kind: 'take', text: 'gloves' },
      { kind: 'take', text: 'Ice grips for icy paths' },
      { kind: 'take', text: 'Ice grips for icy paths' },
      { kind: 'wrong', text: 'Nope' },
      { kind: 'todo', text: 'Book the train' },
    ],
  })
  const before = await list()
  const res = await call(asha, 'POST', notesPath('/suggestions'))

  assert.deepEqual(res.body.ideas, [
    { kind: 'take', text: 'Ice grips for icy paths' },
    { kind: 'todo', text: 'Book the train' },
  ])
  assert.match(sent, /Cliff Walk/)
  assert.doesNotMatch(sent, /the ring|4471/)
  // Nothing is saved until the user chooses
  assert.deepEqual(await list(), before)

  answerWith({ notes: [] })
  assert.equal(
    (await call(asha, 'POST', notesPath('/suggestions'))).status,
    502
  )
})

test('a trip has at most 100 notes, which go when the trip goes', async () => {
  const count = await prisma.tripNote.count({ where: { tripId } })
  await prisma.tripNote.createMany({
    data: Array.from({ length: 100 - count }, () => ({
      tripId,
      kind: 'todo',
      text: 'Full',
    })),
  })

  assert.equal((await add(asha, { kind: 'todo', text: 'More' })).status, 409)
  await call(asha, 'DELETE', `/trips/${tripId}`)
  assert.equal(await prisma.tripNote.count({ where: { tripId } }), 0)
})
