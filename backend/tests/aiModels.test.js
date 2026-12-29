import assert from 'node:assert/strict'
import { afterEach, beforeEach, mock, test } from 'node:test'

process.env.GEMINI_API_KEY = 'test-gemini-key'
process.env.GROQ_API_KEY = 'test-groq-key'

const { askForData } = await import('../src/lib/ai.js')

const FLASH = 'gemini-3.5-flash-lite'
const GPT = 'openai/gpt-oss-120b'
const QWEN = 'qwen/qwen3.8-27b'
const HELIUM = 'gemini-helium'
const schema = { type: 'object' }

const realFetch = globalThis.fetch
let now = Date.now()
let asked
let answers

// Every test starts after all resting times have passed
beforeEach(() => {
  now += 60 * 60 * 1000
  mock.timers.enable({ apis: ['Date'], now })
  asked = []
  answers = {}

  // Each model gives the answer the test sets for it, or is full
  globalThis.fetch = async (url, options) => {
    const body = JSON.parse(options.body)
    const answer = answers[body.model]

    asked.push(body.model)
    if (answer instanceof Error) throw answer
    if (answer === undefined) return Response.json({}, { status: 503 })
    if (typeof answer === 'number') {
      return Response.json({}, { status: answer })
    }

    return Response.json(
      url.includes('groq')
        ? {
            choices: [
              { finish_reason: 'stop', message: { content: answer } },
            ],
          }
        : {
            status: 'completed',
            steps: [
              { type: 'model_output', content: [{ type: 'text', text: answer }] },
            ],
          }
    )
  }
})

afterEach(() => {
  mock.timers.reset()
  globalThis.fetch = realFetch
})

const messages = [{ role: 'user', text: 'Hi' }]
const ask = () => askForData({ instructions: 'Help', messages, schema })

test('the first model answers when it can', async () => {
  answers = { [FLASH]: '{"ok":1}', [GPT]: '{"ok":2}' }

  assert.deepEqual(await ask(), { data: { ok: 1 }, model: FLASH })
  assert.deepEqual(asked, [FLASH])
})

test('Groq answers when Gemini is full, too slow or refuses', async () => {
  const problems = [503, 429, 400, new DOMException('Slow', 'TimeoutError')]

  for (const problem of problems) {
    mock.timers.tick(61_000)
    asked = []
    answers = { [FLASH]: problem, [GPT]: '{"ok":2}' }

    assert.equal((await ask()).model, GPT)
    assert.deepEqual(asked, [FLASH, GPT])
  }
})

test('a broken answer is not used', async () => {
  answers = { [FLASH]: 'Sure! Here is', [GPT]: '', [QWEN]: '{"ok":3}' }

  assert.deepEqual(await ask(), { data: { ok: 3 }, model: QWEN })
})

test('a full model goes last for a minute', async () => {
  answers = { [GPT]: '{"ok":2}' }
  await ask()
  asked = []
  await ask()
  assert.deepEqual(asked, [GPT])

  mock.timers.tick(61_000)
  asked = []
  await ask()
  assert.deepEqual(asked, [FLASH, GPT])
})

test('the user gets a clear message when every model is full', async () => {
  await assert.rejects(ask, { status: 503, code: 'ai_busy' })
  assert.deepEqual(asked, [FLASH, GPT, QWEN, HELIUM])
})

test('both services get the whole chat', async () => {
  const sent = []
  const answer = globalThis.fetch
  globalThis.fetch = (url, options) => {
    sent.push(JSON.parse(options.body))
    return answer(url, options)
  }
  answers = { [GPT]: '{"reply":"Hello again"}' }

  const { data } = await askForData({
    instructions: 'Help',
    schema,
    messages: [
      { role: 'user', text: 'Hi' },
      { role: 'assistant', text: 'Hello' },
      { role: 'user', text: 'Again' },
    ],
  })

  assert.equal(data.reply, 'Hello again')
  assert.deepEqual(
    sent[0].input.map((step) => step.type),
    ['user_input', 'model_output', 'user_input']
  )
  assert.deepEqual(
    sent[1].messages.map(({ role, content }) => [role, content]),
    [
      ['system', 'Help'],
      ['user', 'Hi'],
      ['assistant', 'Hello'],
      ['user', 'Again'],
    ]
  )
})
