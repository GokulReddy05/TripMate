import assert from 'node:assert/strict'
import { after, afterEach, before, test } from 'node:test'
import { createTestUser, startServer } from './helpers.js'

const { prisma } = await import('../src/lib/prisma.js')

const realFetch = globalThis.fetch
let api
let asha
let ravi
let sent

before(async () => {
  api = await startServer()
  ;[asha, ravi] = await Promise.all([createTestUser(), createTestUser()])
})

afterEach(() => {
  globalThis.fetch = realFetch
})

after(async () => {
  await Promise.all([asha?.remove(), ravi?.remove()])
  await api.stop()
})

// The AI services are replaced by a stand-in, which only Gemini answers
function answerWith(reply, status = 200, changes = [], tripId = '') {
  const text = JSON.stringify({ reply, tripId, changes })

  globalThis.fetch = async (url, options) => {
    if (String(url).startsWith('https://api.groq.com')) {
      return Response.json({}, { status })
    }

    if (!String(url).startsWith('https://generativelanguage')) {
      return realFetch(url, options)
    }

    sent = JSON.parse(options.body)
    const steps = [{ type: 'model_output', content: [{ type: 'text', text }] }]
    return Response.json({ status: 'completed', steps }, { status })
  }
}

function call(user, method, path, body) {
  const cookie = `tripmate_access=${user.session.accessToken}`

  return api.request(method, `/api${path}`, { body, cookie })
}

const ask = (user, text) => call(user, 'POST', '/ai/messages', { text })
const getChat = async (user) =>
  (await call(user, 'GET', '/ai/messages')).body.messages.map(
    ({ role, text }) => [role, text]
  )

test('the chat is kept, and the AI sees earlier messages', async () => {
  answerWith('Pack a coat.')
  assert.equal((await ask(asha, 'What should I pack?')).status, 201)
  answerWith('Yes, gloves too.')
  const res = await ask(asha, 'Gloves?')

  assert.equal(res.body.messages.length, 2)
  assert.deepEqual(
    sent.input.map((step) => [step.type, step.content[0].text]),
    [
      ['user_input', 'What should I pack?'],
      ['model_output', 'Pack a coat.'],
      ['user_input', 'Gloves?'],
    ]
  )
  assert.equal(sent.store, false)
  assert.deepEqual(await getChat(asha), [
    ['user', 'What should I pack?'],
    ['assistant', 'Pack a coat.'],
    ['user', 'Gloves?'],
    ['assistant', 'Yes, gloves too.'],
  ])
})

test("the AI knows the user's own trips, but not notes or other users", async () => {
  const year = new Date().getUTCFullYear() + 1
  const trip = (journeyName) => ({
    journeyName,
    travelType: 'Solo',
    destination: { name: 'Kyoto', country: 'Japan' },
    startDate: `${year}-05-01`,
    endDate: `${year}-05-02`,
    days: [
      {
        date: `${year}-05-01`,
        activities: [
          { category: 'Food', title: 'Ramen night', notes: 'Booking 4471' },
        ],
      },
    ],
  })
  await call(asha, 'POST', '/trips', trip('Asha in Kyoto'))
  await call(ravi, 'POST', '/trips', trip('Ravi in Kyoto'))
  answerWith('You have one trip.')
  await ask(asha, 'What are my trips?')

  assert.match(sent.system_instruction, /Asha in Kyoto/)
  assert.match(sent.system_instruction, /Ramen night/)
  assert.doesNotMatch(sent.system_instruction, /Ravi in Kyoto/)
  assert.doesNotMatch(JSON.stringify(sent), /4471/)
  assert.ok(!JSON.stringify(sent).includes(asha.email))
})

test('a failed question is not saved', async () => {
  const before = await getChat(asha)

  answerWith('', 200)
  assert.equal((await ask(asha, 'Hello?')).status, 502)
  answerWith('', 503)
  assert.equal((await ask(asha, 'Hello?')).body.error.code, 'ai_busy')
  assert.equal((await ask(asha, '   ')).status, 400)
  assert.deepEqual(await getChat(asha), before)
})

test('each user sees and clears only their own chat', async () => {
  answerWith('Hi Ravi.')
  await ask(ravi, 'Hello')

  assert.deepEqual(await getChat(ravi), [
    ['user', 'Hello'],
    ['assistant', 'Hi Ravi.'],
  ])
  assert.equal((await call(asha, 'DELETE', '/ai/messages')).status, 204)
  assert.deepEqual(await getChat(asha), [])
  assert.equal((await getChat(ravi)).length, 2)

  await call(ravi, 'DELETE', '/profile/data')
  assert.deepEqual(await getChat(ravi), [])
  assert.equal((await api.request('GET', '/api/ai/messages')).status, 401)
})

test('only the newest 100 messages are kept', async () => {
  await prisma.chatMessage.createMany({
    data: Array.from({ length: 100 }, (_, i) => ({
      userId: asha.id,
      role: i % 2 ? 'assistant' : 'user',
      text: `Old ${i}`,
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i)),
    })),
  })
  answerWith('New answer')
  await ask(asha, 'New question')
  const chat = await getChat(asha)

  assert.equal(chat.length, 100)
  assert.deepEqual(chat[0], ['user', 'Old 2'])
  assert.deepEqual(chat.at(-1), ['assistant', 'New answer'])
  assert.equal(sent.input.length, 13)
})
