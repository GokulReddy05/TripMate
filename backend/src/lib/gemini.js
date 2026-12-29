import { env } from '../config/env.js'
import { HttpError } from '../middleware/errors.js'

const API_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions'
const TIMEOUT_MS = 25_000

export const isAiReady = Boolean(env.GEMINI_API_KEY)

function aiFailed() {
  return new HttpError(
    502,
    'ai_failed',
    "The AI couldn't answer this time. Please try again."
  )
}

async function callModel(model, request) {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        model,
        // Don't keep the conversation on Google's side
        store: false,
        ...request,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })

    return { status: response.status, answer: await response.json() }
  } catch (error) {
    // No answer in time counts as busy, so the backup gets a try
    return { status: 504, answer: { error: { message: error.name } } }
  }
}

// The only place that calls Gemini. Returns the answer's text and which model
// wrote it.
async function getAnswer(request) {
  if (!isAiReady) {
    throw new HttpError(503, 'ai_not_ready', "AI isn't set up yet.")
  }

  let result
  let usedModel

  // The second model is only for when the first is full, used up or too slow
  for (const model of [env.GEMINI_MODEL, env.GEMINI_BACKUP_MODEL]) {
    usedModel = model
    result = await callModel(model, request)

    if (result.status !== 429 && result.status < 500) break

    console.error(`${model} is busy:`, result.status)
  }

  const { status, answer } = result

  if (status === 429 || status >= 500) {
    throw new HttpError(
      503,
      'ai_busy',
      'The AI is busy right now. Please try again later.'
    )
  }

  if (status !== 200 || answer?.status !== 'completed') {
    console.error('Gemini failed:', status, answer?.error?.message ?? answer?.status)
    throw aiFailed()
  }

  const text = (answer.steps ?? [])
    .filter((step) => step.type === 'model_output')
    .flatMap((step) => step.content ?? [])
    .filter((part) => part.type === 'text')
    .map((part) => part.text)
    .join('')
    .trim()

  return { text, model: usedModel }
}

// Returns the model and `data`, an object in the shape of `schema` (JSON
// Schema). Check it before using it: AI answers can be wrong.
export async function askGemini({ instructions, input, schema }) {
  const { text, model } = await getAnswer({
    system_instruction: instructions,
    input: JSON.stringify(input),
    response_format: { type: 'text', mime_type: 'application/json', schema },
    generation_config: { thinking_level: 'low', max_output_tokens: 16_000 },
  })

  try {
    return { data: JSON.parse(text), model }
  } catch {
    console.error('Gemini did not answer with JSON')
    throw aiFailed()
  }
}

// Continues a chat: messages are [{ role: 'user' | 'assistant', text }]
export async function chatWithGemini({ instructions, messages }) {
  const { text } = await getAnswer({
    system_instruction: instructions,
    input: messages.map((message) => ({
      type: message.role === 'user' ? 'user_input' : 'model_output',
      content: [{ type: 'text', text: message.text }],
    })),
    generation_config: { thinking_level: 'low', max_output_tokens: 4_000 },
  })

  if (!text) throw aiFailed()

  return text
}
