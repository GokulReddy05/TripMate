import { HttpError } from '../middleware/errors.js'
import { askGemini, isGeminiReady } from './gemini.js'
import { askGroq, isGroqReady } from './groq.js'

const TIMEOUT_MS = 15_000
// No new model is tried after this, so nobody waits for minutes
const MAX_TOTAL_MS = 40_000
// How long a full model is left alone before it goes first again
const COOLDOWN_MS = 60_000

// All free, and tried in this order. They come from two companies, so one of
// them having problems doesn't stop the AI features.
const models = [
  { ask: askGemini, isReady: isGeminiReady, name: 'gemini-3.5-flash-lite' },
  { ask: askGroq, isReady: isGroqReady, name: 'openai/gpt-oss-120b' },
  { ask: askGroq, isReady: isGroqReady, name: 'qwen/qwen3.8-27b' },
  { ask: askGemini, isReady: isGeminiReady, name: 'gemini-helium' },
].filter((model) => model.isReady)

// Model name -> when it may go first again
const busyUntil = new Map()

export const isAiReady = models.length > 0

const isBusyStatus = (status) => status === 429 || status >= 500

// Models that were just full go last instead of being skipped
function getOrder() {
  const isResting = ({ name }) => (busyUntil.get(name) ?? 0) > Date.now()

  return [
    ...models.filter((model) => !isResting(model)),
    ...models.filter(isResting),
  ]
}

async function tryModel({ ask, name }, question, parse) {
  let result

  try {
    result = await ask(name, question, AbortSignal.timeout(TIMEOUT_MS))
  } catch (error) {
    // Too slow or unreachable, which counts as busy
    result = { status: 504, problem: error.name }
  }

  if (result.text?.trim()) {
    try {
      return { answer: parse(result.text.trim()), model: name }
    } catch {
      result = { status: result.status, problem: 'not valid JSON' }
    }
  }

  const isBusy = isBusyStatus(result.status)

  if (isBusy) busyUntil.set(name, Date.now() + COOLDOWN_MS)

  // Never the question, which is private
  console.error(`${name} failed:`, result.status, result.problem ?? 'no answer')

  return { isBusy }
}

// The only way the app asks an AI. Moves on to the next model until one
// answers.
async function askAnyModel(question, parse) {
  if (!isAiReady) {
    throw new HttpError(503, 'ai_not_ready', "AI isn't set up yet.")
  }

  const startedAt = Date.now()
  let wasBusy = false

  for (const model of getOrder()) {
    if (Date.now() - startedAt > MAX_TOTAL_MS) break

    const result = await tryModel(model, question, parse)

    if (result.model) return result

    wasBusy ||= result.isBusy
  }

  throw wasBusy
    ? new HttpError(
        503,
        'ai_busy',
        'The AI is busy right now. Please try again later.'
      )
    : new HttpError(
        502,
        'ai_failed',
        "The AI couldn't answer this time. Please try again."
      )
}

// Returns the model and `data`, an object in the shape of `schema` (JSON
// Schema, where every field is required). Check it before using it: AI answers
// can be wrong.
export async function askForData({ instructions, input, schema }) {
  const question = {
    instructions,
    messages: [{ role: 'user', text: JSON.stringify(input) }],
    schema,
    maxTokens: 16_000,
  }
  const { answer, model } = await askAnyModel(question, JSON.parse)

  return { data: answer, model }
}

// Continues a chat: messages are [{ role: 'user' | 'assistant', text }]
export async function askForReply({ instructions, messages }) {
  const question = { instructions, messages, maxTokens: 3_000 }
  const { answer } = await askAnyModel(question, String)

  return answer
}
