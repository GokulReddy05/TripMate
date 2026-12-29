import { env } from '../config/env.js'

const API_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions'

export const isGeminiReady = Boolean(env.GEMINI_API_KEY)

// Asks one Gemini model. Returns { status, text }, or { status, problem }
// when there is no complete answer.
export async function askGemini(model, question, signal) {
  const { instructions, messages, schema, maxTokens } = question
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': env.GEMINI_API_KEY,
    },
    body: JSON.stringify({
      model,
      system_instruction: instructions,
      input: messages.map((message) => ({
        type: message.role === 'user' ? 'user_input' : 'model_output',
        content: [{ type: 'text', text: message.text }],
      })),
      ...(schema && {
        response_format: { type: 'text', mime_type: 'application/json', schema },
      }),
      generation_config: { thinking_level: 'low', max_output_tokens: maxTokens },
      // Don't keep the conversation on Google's side
      store: false,
    }),
    signal,
  })
  const answer = await response.json()

  if (!response.ok || answer.status !== 'completed') {
    return {
      status: response.status,
      problem: answer.error?.message ?? answer.status,
    }
  }

  const text = (answer.steps ?? [])
    .filter((step) => step.type === 'model_output')
    .flatMap((step) => step.content ?? [])
    .filter((part) => part.type === 'text')
    .map((part) => part.text)
    .join('')

  return { status: response.status, text }
}
