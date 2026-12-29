import assert from 'node:assert/strict'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import { createTestUser, startServer } from './helpers.js'

const { prisma } = await import('../src/lib/prisma.js')

const year = new Date().getUTCFullYear() + 1
const DAY_1 = `${year}-05-01`
const DAY_2 = `${year}-05-02`
const DAY_3 = `${year}-05-03`

const realFetch = globalThis.fetch
let api
let asha
let ravi
let trip
let sent

before(async () => {
  api = await startServer()
  ;[asha, ravi] = await Promise.all([createTestUser(), createTestUser()])
})

beforeEach(async () => {
  await prisma.trip.deleteMany({ where: { userId: asha.id } })
  trip = (
    await call(asha, 'POST', '/trips', {
      journeyName: 'Kyoto Trip',
      travelType: 'Solo',
      destination: { name: 'Kyoto', country: 'Japan' },
      startDate: DAY_1,
      endDate: DAY_3,
      days: [
        {
          date: DAY_1,
          activities: [
            {
              category: 'Activity',
              title: 'Nijo Castle',
              time: '09:00',
              notes: 'Booking 4471',
            },
            { category: 'Food', title: 'Ramen', time: '19:00' },
          ],
        },
      ],
    })
  ).body.trip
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

// Sends a question that the AI answers with these changes
async function askFor(changes, { tripId = 't1', beforeAnswer } = {}) {
  globalThis.fetch = async (url, options) => {
    if (!String(url).startsWith('https://generativelanguage')) {
      return realFetch(url, options)
    }

    sent = JSON.parse(options.body)
    await beforeAnswer?.()
    const text = JSON.stringify({ reply: 'Done!', tripId, changes })
    return Response.json({
      status: 'completed',
      steps: [{ type: 'model_output', content: [{ type: 'text', text }] }],
    })
  }

  const res = await call(asha, 'POST', '/ai/messages', { text: 'Change it' })

  assert.equal(res.status, 201)
  return { change: res.body.change, reply: res.body.messages[1].text }
}

const change = (action, fields) => ({
  action,
  activityId: '',
  date: '',
  time: '',
  category: 'unchanged',
  title: '',
  notes: '',
  isYourIdea: false,
  ...fields,
})

const getPlan = async () =>
  (await call(asha, 'GET', `/trips/${trip.id}`)).body.trip.days.map((day) => [
    day.date,
    ...day.activities.map(({ time, title }) => `${time} ${title}`),
  ])
const originalPlan = [[DAY_1, '09:00 Nijo Castle', '19:00 Ramen']]

test('the AI can add, move and remove activities in one request', async () => {
  const { change: result, reply } = await askFor([
    change('add', {
      date: DAY_1,
      time: '12:30',
      category: 'Food',
      title: 'Nishiki Market',
    }),
    change('update', { activityId: 'a1', date: DAY_2, time: '10:00' }),
    change('remove', { activityId: 'a2' }),
  ])

  assert.deepEqual(await getPlan(), [
    [DAY_1, '12:30 Nishiki Market'],
    [DAY_2, '10:00 Nijo Castle'],
  ])
  assert.match(reply, /^Done!\n\nSaved to Kyoto Trip:\n- Added Nishiki Market/)
  assert.match(reply, /Nijo Castle: moved from .* at 09:00 to .* at 10:00/)
  assert.match(reply, /Removed Ramen/)
  assert.deepEqual(result.before.days, trip.days)
  assert.equal(result.trip.days.length, 2)
})

test('private notes stay on a moved activity and are never sent', async () => {
  const { change: result } = await askFor([
    change('update', { activityId: 'a1', time: '20:00', notes: 'New' }),
  ])
  const [ramen, castle] = result.trip.days[0].activities

  assert.equal(ramen.title, 'Ramen')
  assert.equal(castle.notes, 'Booking 4471')
  assert.equal(castle.id, trip.days[0].activities[0].id)
  assert.doesNotMatch(JSON.stringify(sent), /4471/)
})

test('only ideas from the AI get the AI label', async () => {
  const add = (title, isYourIdea) =>
    change('add', { date: DAY_3, category: 'Food', title, isYourIdea })
  const { change: result } = await askFor([
    add('Dinner with Mia', false),
    add('Gion Kappa', true),
  ])
  const [mine, idea] = result.trip.days[1].activities
  const saved = await prisma.aiItinerary.findUnique({
    where: { id: idea.aiItineraryId },
  })

  assert.equal(mine.aiItineraryId, null)
  assert.equal(saved.userId, asha.id)
  assert.equal(saved.days[0].activities.length, 1)
})

test('one bad change means nothing is changed', async () => {
  const good = change('remove', { activityId: 'a2' })
  const idea = { category: 'Food', title: 'Sushi', isYourIdea: true }
  const countIdeas = () =>
    prisma.aiItinerary.count({ where: { userId: asha.id } })
  const ideasBefore = await countIdeas()
  const bad = [
    [change('remove', { activityId: 'a9' }), /ask again/],
    [change('add', { ...idea, date: `${year}-06-01` }), /outside your trip/],
    [change('add', { ...idea, date: DAY_1, time: '25:00' }), /ask again/],
    [change('add', { date: DAY_1, category: 'Food' }), /ask again/],
    [good, /no longer in your trip/],
  ]

  for (const [badChange, message] of bad) {
    const { change: result, reply } = await askFor([good, badChange])

    assert.equal(result, null)
    assert.match(reply, /^I couldn't make that change/)
    assert.match(reply, message)
    assert.doesNotMatch(reply, /Done|Saved to/)
  }

  assert.equal((await askFor([good], { tripId: 't7' })).change, null)
  assert.deepEqual(await getPlan(), originalPlan)
  assert.equal(await countIdeas(), ideasBefore)
})

test("the AI can't reach another user's trip", async () => {
  await askFor([change('remove', { activityId: 'a1' })], { tripId: trip.id })
  await prisma.trip.update({
    where: { id: trip.id },
    data: { userId: ravi.id },
  })
  await askFor([change('remove', { activityId: 'a1' })])

  assert.equal(
    await prisma.activity.count({ where: { day: { tripId: trip.id } } }),
    2
  )
})

test('something saved while the AI was thinking is kept', async () => {
  const { reply } = await askFor([change('remove', { activityId: 'a2' })], {
    beforeAnswer: () =>
      prisma.day.create({
        data: {
          tripId: trip.id,
          date: new Date(DAY_2),
          activities: {
            create: { category: 'Cafe', title: 'Tea house', position: 0 },
          },
        },
      }),
  })

  assert.match(reply, /Removed Ramen/)
  assert.deepEqual(await getPlan(), [
    [DAY_1, '09:00 Nijo Castle'],
    [DAY_2, ' Tea house'],
  ])
})

test('a change can be undone by saving the earlier trip', async () => {
  const { change: result } = await askFor([
    change('remove', { activityId: 'a1' }),
  ])
  const { id, createdAt, checklist, days, ...fields } = result.before
  const res = await call(asha, 'PUT', `/trips/${id}`, {
    ...fields,
    days: days.map(({ date, activities }) => ({
      date,
      activities: activities.map(({ id, ...activity }) => activity),
    })),
  })

  assert.equal(res.status, 200)
  assert.deepEqual(await getPlan(), originalPlan)
})
