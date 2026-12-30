import assert from 'node:assert/strict'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import { createTestUser, startServer } from './helpers.js'

const { prisma } = await import('../src/lib/prisma.js')

const year = new Date().getUTCFullYear() + 1
const DAY_1 = `${year}-05-01`
const DAY_2 = `${year}-05-02`
const DAY_3 = `${year}-05-03`
const DAY_4 = `${year}-05-04`

const realFetch = globalThis.fetch
let api
let user
let trip
let questions

before(async () => {
  api = await startServer()
  user = await createTestUser()
})

beforeEach(async () => {
  await prisma.trip.deleteMany({ where: { userId: user.id } })
  const activity = (title) => ({ category: 'Activity', title, notes: 'Mine' })
  trip = (
    await call('POST', '/trips', {
      journeyName: 'Kyoto Trip',
      travelType: 'Solo',
      destination: {
        name: 'Kyoto',
        country: 'Japan',
        latitude: 35.01,
        longitude: 135.77,
      },
      startDate: DAY_1,
      endDate: DAY_3,
      days: [
        { date: DAY_1, activities: [activity('Nijo Castle')] },
        { date: DAY_3, activities: [activity('Gion')] },
      ],
    })
  ).body.trip
})

afterEach(() => {
  globalThis.fetch = realFetch
})

after(async () => {
  await user?.remove()
  await api.stop()
})

function call(method, path, body) {
  const cookie = `tripmate_access=${user.session.accessToken}`

  return api.request(method, `/api${path}`, { body, cookie })
}

// The AI gives these answers in turn, and repeats the last one
async function ask(answers, { places = [], weatherStatus = 200 } = {}) {
  questions = []
  globalThis.fetch = async (url, options) => {
    const { hostname, searchParams } = new URL(url)

    if (hostname.endsWith('open-meteo.com')) {
      const time = [searchParams.get('start_date')]
      const daily = { time }
      for (const field of searchParams.get('daily').split(',')) {
        daily[field] = [21]
      }
      return Response.json({ daily }, { status: weatherStatus })
    }

    if (hostname === 'photon.komoot.io') {
      return Response.json({ features: places })
    }

    if (hostname !== 'generativelanguage.googleapis.com') {
      return realFetch(url, options)
    }

    const { input } = JSON.parse(options.body)
    const answer = answers[Math.min(questions.length, answers.length - 1)]
    questions.push(input.map((step) => step.content[0].text))
    const text = JSON.stringify({ reply: 'Done!', tripId: 't1', ...answer })
    return Response.json({
      status: 'completed',
      steps: [{ type: 'model_output', content: [{ type: 'text', text }] }],
    })
  }

  const res = await call('POST', '/ai/messages', { text: 'Please' })

  assert.equal(res.status, 201)
  return { change: res.body.change, reply: res.body.messages[1].text }
}

const dates = (startDate, endDate, movePlan = false) => ({
  dates: { startDate, endDate, movePlan },
})
const getTrips = async () => (await call('GET', '/trips')).body.trips
const getPlan = ({ startDate, endDate, days }) => [
  startDate,
  endDate,
  ...days.map((day) => [day.date, ...day.activities.map(({ title }) => title)]),
]

test('a trip can be made longer or moved with its plan', async () => {
  const longer = await ask([dates(DAY_1, DAY_4)])

  assert.equal(longer.change.kind, 'updated')
  assert.match(longer.reply, /Dates: .* is now /)
  assert.deepEqual(getPlan(longer.change.trip), [
    DAY_1,
    DAY_4,
    [DAY_1, 'Nijo Castle'],
    [DAY_3, 'Gion'],
  ])

  const moved = await ask([dates(DAY_2, `${year}-05-05`, true)])

  assert.deepEqual(getPlan(moved.change.trip), [
    DAY_2,
    `${year}-05-05`,
    [DAY_2, 'Nijo Castle'],
    [DAY_4, 'Gion'],
  ])
  assert.equal(moved.change.trip.days[0].activities[0].notes, 'Mine')

  // The length stays, also when the AI gets the last day wrong
  const wrongEnd = await ask([dates(DAY_1, DAY_1, true)])
  assert.equal(wrongEnd.change.trip.endDate, DAY_4)
})

test('a shorter trip never loses activities', async () => {
  const { change, reply } = await ask([dates(DAY_1, DAY_2)])

  assert.equal(change, null)
  assert.match(reply, /fall outside the new dates: Gion/)

  // Moving the activity away in the same request makes it possible
  const update = {
    action: 'update',
    activityId: 'a2',
    date: DAY_2,
    time: '',
    category: 'unchanged',
    title: '',
  }
  const shorter = await ask([{ ...dates(DAY_1, DAY_2), changes: [update] }])

  assert.deepEqual(getPlan(shorter.change.trip), [
    DAY_1,
    DAY_2,
    [DAY_1, 'Nijo Castle'],
    [DAY_2, 'Gion'],
  ])
})

test('impossible dates are refused', async () => {
  for (const wrong of [dates(DAY_3, DAY_1), dates(DAY_1, `${year + 1}-05-01`)]) {
    assert.equal((await ask([wrong])).change, null)
  }

  assert.deepEqual(getPlan((await getTrips())[0]), getPlan(trip))
})

test('the checklist can be changed', async () => {
  const item = (action, label) => ({ action, label })
  const { change, reply } = await ask([
    {
      checklist: [
        item('add', 'Rail pass'),
        item('check', 'passport'),
        item('remove', 'Visa'),
      ],
    },
  ])
  const { checklist } = change.trip

  assert.equal(checklist.find(({ label }) => label === 'Passport').isDone, true)
  assert.ok(!checklist.some(({ label }) => label === 'Visa'))
  assert.equal(checklist.at(-1).label, 'Rail pass')
  assert.match(reply, /Checklist: added Rail pass/)
  assert.equal(change.before.checklist.length, 6)

  const missing = await ask([{ checklist: [item('check', 'Unicorn')] }])
  assert.equal(missing.change, null)
})

test('the assistant can add notes, which are easy to undo', async () => {
  const { change, reply } = await ask([
    {
      notes: [
        { kind: 'take', text: 'Warm gloves', isYourIdea: true },
        { kind: 'todo', text: 'Call Mia', isYourIdea: false },
      ],
    },
  ])
  const { notes } = (await call('GET', `/trips/${trip.id}/notes`)).body

  assert.match(reply, /- To take: Warm gloves\n- To do: Call Mia/)
  assert.deepEqual(notes.map(({ id }) => id).sort(), change.noteIds.sort())
  assert.equal(notes.find(({ text }) => text === 'Warm gloves').isFromAi, true)
  assert.equal(notes.find(({ text }) => text === 'Call Mia').isFromAi, false)
})

test('a trip is created only for a place on the map', async () => {
  const request = {
    tripId: 'new',
    ...dates(DAY_1, DAY_2),
    newTrip: {
      journeyName: 'Goa Break',
      place: 'Goa',
      country: 'India',
      travelType: 'Friends',
    },
    changes: [
      {
        action: 'add',
        date: DAY_2,
        time: '09:00',
        category: 'Activity',
        title: 'Aguada Fort',
        notes: '',
        isYourIdea: true,
      },
    ],
  }
  const refused = await ask([request])

  assert.equal(refused.change, null)
  assert.match(refused.reply, /couldn't find Goa/)
  assert.equal((await getTrips()).length, 1)

  const goa = {
    properties: { name: 'Goa', country: 'India' },
    geometry: { coordinates: [74.08, 15.3] },
  }
  const { change, reply } = await ask([request], { places: [goa] })

  assert.equal(change.kind, 'created')
  assert.equal(change.before, null)
  assert.equal(change.trip.destination.latitude, 15.3)
  assert.equal(change.trip.checklist.length, 6)
  assert.ok(change.trip.days[0].activities[0].aiItineraryId)
  assert.match(reply, /New trip to Goa, India/)
  assert.equal((await getTrips()).length, 2)

  // A forgotten plan is asked for once
  const newTrip = { ...request.newTrip, wantsPlan: true }
  const second = await ask(
    [{ ...request, newTrip, changes: [] }, { ...request, newTrip }],
    { places: [goa] }
  )

  assert.match(questions[1].at(-1), /The plan is missing/)
  assert.equal(second.change.trip.days.length, 1)
  assert.equal((await getTrips()).length, 3)
})

test('the AI can only ask for a delete button', async () => {
  const { change, reply } = await ask([
    { deleteTrip: true, reply: 'I deleted it.', ...dates(DAY_1, DAY_4) },
  ])

  assert.equal(change.kind, 'delete')
  assert.equal(change.trip.id, trip.id)
  assert.match(reply, /press Delete Trip below/)
  assert.doesNotMatch(reply, /I deleted/)
  assert.deepEqual(getPlan((await getTrips())[0]), getPlan(trip))
})

test('the AI hears the weather once, then answers', async () => {
  const { reply } = await ask([
    { checkWeather: true, reply: 'Checking', ...dates(DAY_1, DAY_4) },
    { checkWeather: true, reply: 'Take a light jacket.' },
  ])

  assert.equal(reply, 'Take a light jacket.')
  assert.equal(questions.length, 2)
  assert.match(questions[1].at(-1), /^\[TripMate app\] Weather/)
  assert.equal((await getTrips())[0].endDate, DAY_3)
})

test('the AI can correct a refused change once', async () => {
  const { change } = await ask([
    dates(DAY_1, DAY_2),
    dates(DAY_1, DAY_4),
  ])

  assert.equal(change.trip.endDate, DAY_4)
  assert.match(questions[1].at(-1), /Nothing was saved/)

  await ask([dates(DAY_4, DAY_1)])
  assert.equal(questions.length, 2)

  const asked = await ask([dates(DAY_4, DAY_1), { reply: 'Which dates?' }])
  assert.equal(asked.reply, 'Which dates?')
})
