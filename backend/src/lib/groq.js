import { env } from '../config/env.js'

const API_URL = 'https://api.groq.com/openai/v1/chat/completions'
// The free plan allows 8,000 tokens a minute, question and answer together
const MAX_TOKENS = 6_000

export const isGroqReady = Boolean(env.GROQ_API_KEY)

// Asks one model on Groq. Returns { status, text }, or { status, problem }
// when there is no complete answer.
export async function askGroq(model, question, signal) {
  const { instructions, messages, schema, maxTokens } = question
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: instructions },
        ...messages.map(({ role, text }) => ({ role, content: text })),
      ],
      ...(schema && {
        response_format: {
          type: 'json_schema',
          json_schema: { name: 'answer', strict: true, schema },
        },
      }),
      reasoning_effort: 'low',
      max_completion_tokens: Math.min(maxTokens, MAX_TOKENS),
    }),
    signal,
  })
  const answer = await response.json()
  const choice = answer.choices?.[0]

  if (!response.ok || choice?.finish_reason !== 'stop') {
    return {
      status: response.status,
      problem: answer.error?.message ?? choice?.finish_reason,
    }
  }

  return { status: response.status, text: choice.message.content }
}
