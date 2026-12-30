import assert from 'node:assert/strict'
import { after, afterEach, before, test } from 'node:test'
import { createTestUser, startServer } from './helpers.js'

const request = {
  destination: { name: 'Kyoto', country: 'Japan' },
  travelType: 'Couple',
  wishes: 'Quiet temples',
  days: [
    {
      date: '2027-01-22',
      activities: [{ category: 'Food', title: 'Ramen', time: '19:00' }],
    },
    { date: '2027-01-23', activities: [] },
  ],
  alreadyPlanned: ['Nijo Castle'],
}
const idea = (title, changes) => ({
  category: 'Activity',
  title,
  time: '09:30',
  notes: '',
  ...changes,
})

const realFetch = globalThis.fetch
let api
let user
let sent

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

// The AI services are replaced by a stand-in, which only Gemini answers
function answerWith(body, status = 200) {
  sent = null
  globalThis.fetch = async (url, options) => {
    if (String(url).startsWith('https://api.groq.com')) {
      return Response.json({}, { status })
    }

    if (!String(url).startsWith('https://generativelanguage')) {
      return realFetch(url, options)
    }

    sent = { headers: options.headers, body: JSON.parse(options.body) }
    return Response.json(body, { status })
  }
}

function answerWithDays(days) {
  const text = JSON.stringify({ days })

  answerWith({
    status: 'completed',
    steps: [
      { type: 'thought' },
      { type: 'model_output', content: [{ type: 'text', text }] },
    ],
  })
}

function ask(body = request, account = user) {
  const cookie = account && `tripmate_access=${account.session.accessToken}`

  return api.request('POST', '/api/ai/itineraries', { body, cookie })
}

test('only suggestions that follow our rules are returned', async () => {
  answerWithDays([
    {
      date: '2027-01-22',
      activities: [
        idea('Fushimi Inari Shrine'),
        idea('ramen'),
        idea('Nijo Castle'),
        idea('Bad time', { time: '25:00' }),
        idea('Bad category', { category: 'Hotel' }),
        idea(''),
      ],
    },
    {
      date: '2027-01-23',
      activities: [idea('Fushimi Inari Shrine'), idea('Nishiki Market')],
    },
    { date: '2027-02-01', activities: [idea('Outside the trip')] },
  ])
  const res = await ask()

  assert.equal(res.status, 201)
  assert.deepEqual(res.body.itinerary.days, [
    { date: '2027-01-22', activities: [idea('Fushimi Inari Shrine')] },
    { date: '2027-01-23', activities: [idea('Nishiki Market')] },
  ])
  assert.deepEqual(JSON.parse(sent.body.input[0].content[0].text), request)
  assert.equal(sent.body.store, false)
  assert.equal(sent.headers['x-goog-api-key'], 'test-gemini-key')
})

test('ideas stay linked to the AI answer, only for their owner', async () => {
  const other = await createTestUser()
  const call = (account, method, path, body) =>
    api.request(method, `/api${path}`, {
      body,
      cookie: `tripmate_access=${account.session.accessToken}`,
    })

  try {
    answerWithDays([{ date: '2027-01-23', activities: [idea('Gion')] }])
    const { itinerary } = (await ask()).body
    const list = (await call(user, 'GET', '/ai/itineraries')).body.itineraries

    assert.deepEqual(list[0], itinerary)
    assert.deepEqual(
      (await call(other, 'GET', '/ai/itineraries')).body.itineraries,
      []
    )

    const trip = {
      journeyName: 'Kyoto',
      travelType: 'Couple',
      destination: { name: 'Kyoto' },
      startDate: '2027-01-23',
      endDate: '2027-01-23',
      days: [
        {
          date: '2027-01-23',
          activities: [
            { ...idea('Gion'), aiItineraryId: itinerary.id },
            idea('My own plan'),
          ],
        },
      ],
    }
    const getLinks = async (account) =>
      (await call(account, 'POST', '/trips', trip)).body.trip.days[0].activities.map(
        (activity) => activity.aiItineraryId
      )

    assert.deepEqual(await getLinks(user), [itinerary.id, null])
    assert.deepEqual(await getLinks(other), [null, null])
  } finally {
    await other.remove()
  }
})

test('problems at Gemini become clear messages', async () => {
  const cases = [
    [{ error: { message: 'quota' } }, 429, 503, 'ai_busy'],
    [{ error: { message: 'full' } }, 503, 503, 'ai_busy'],
    [{ error: { message: 'bad key' } }, 400, 502, 'ai_failed'],
    [{ status: 'incomplete', steps: [] }, 200, 502, 'ai_failed'],
    [{ status: 'completed', steps: [] }, 200, 502, 'ai_failed'],
  ]

  for (const [body, status, expected, code] of cases) {
    answerWith(body, status)
    const res = await ask()

    assert.equal(res.status, expected)
    assert.equal(res.body.error.code, code)
    assert.ok(!JSON.stringify(res.body).includes('bad key'))
  }

  answerWithDays([])
  assert.equal((await ask()).body.error.code, 'ai_no_ideas')
})

test('ideas for free time stay inside it', async () => {
  const ideas = [
    idea('Too early', { time: '09:00' }),
    idea('Tea house', { time: '14:00' }),
    idea('Too late', { time: '17:00' }),
    idea('No time', { time: '' }),
  ]
  const text = JSON.stringify({
    days: [{ date: '2027-01-22', activities: ideas }],
  })
  const steps = [{ type: 'model_output', content: [{ type: 'text', text }] }]
  const cookie = `tripmate_access=${user.session.accessToken}`
  const askWith = (freeTime) =>
    api.request('POST', '/api/ai/itineraries', {
      cookie,
      body: { ...request, days: request.days.slice(0, 1), freeTime },
    })

  answerWith({ status: 'completed', steps })
  const res = await askWith({ from: '12:00', to: '17:00' })

  assert.deepEqual(
    res.body.itinerary.days[0].activities.map(({ title }) => title),
    ['Tea house']
  )
  assert.equal((await askWith({ from: 'noon', to: '17:00' })).status, 400)
})

test('Gemini is not called without a login or for bad requests', async () => {
  answerWithDays([])

  assert.equal((await ask(request, null)).status, 401)
  assert.equal((await ask({ ...request, days: [] })).status, 400)
  assert.equal((await ask({ ...request, travelType: 'Robot' })).status, 400)
  assert.equal(sent, null)
})

test('each user has their own AI limit', async () => {
  const [other, third] = await Promise.all([
    createTestUser(),
    createTestUser(),
  ])

  try {
    answerWithDays([{ date: '2027-01-23', activities: [idea('Gion')] }])
    for (let i = 0; i < 10; i++) {
      assert.equal((await ask(request, other)).status, 201)
    }

    assert.equal((await ask(request, other)).status, 429)
    assert.equal((await ask(request, third)).status, 201)
  } finally {
    await Promise.all([other.remove(), third.remove()])
  }
})
