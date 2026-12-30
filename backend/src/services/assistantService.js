import { END, START, StateGraph, StateSchema } from '@langchain/langgraph'
import { z } from 'zod'
import { askForData } from '../lib/ai.js'
import { prisma } from '../lib/prisma.js'
import { HttpError } from '../middleware/errors.js'
import {
  answerSchema,
  describeTrips,
  getInstructions,
} from './assistantPrompt.js'
import { listMessages, saveMessages } from './chatService.js'
import {
  applyRequest,
  hasRequest,
  isPlanMissing,
  prepareRequest,
} from './tripChangeService.js'
import { listTrips } from './tripService.js'
import { getTripWeather } from './weatherService.js'

// How much of the chat the AI gets to see
const MAX_SENT_MESSAGES = 12
// One question can never take more steps than this, or use more AI calls than
// three: the first, one after the weather and one after a refused change
const MAX_STEPS = 8
// Changing a trip takes more steps than the usual 5 seconds may allow
const TRANSACTION = { timeout: 15_000 }

const State = new StateSchema({
  // Set at the start
  userId: z.string(),
  question: z.object({ text: z.string(), askedAt: z.date() }),
  trips: z.array(z.any()),
  // Short ids to real ones: { tripIds, activityIds }
  ids: z.any(),
  instructions: z.string(),
  // What the AI sees, which grows with what the app tells it
  messages: z.array(z.any()),
  // Filled in along the way
  answer: z.any(),
  model: z.string().optional(),
  hasWeather: z.boolean().default(false),
  // Why the last change was refused
  problem: z.string().default(''),
  result: z.any(),
})

// The AI's next message, after hearing from the app
function hear({ messages, answer }, text) {
  return [
    ...messages,
    { role: 'assistant', text: JSON.stringify(answer) },
    { role: 'user', text: `[TripMate app] ${text}` },
  ]
}

async function think({ instructions, messages, question, problem }) {
  try {
    const { data, model } = await askForData({
      instructions,
      messages,
      schema: answerSchema,
      maxTokens: 4_000,
      startedAt: question.askedAt.getTime(),
    })

    return { answer: data ?? {}, model }
  } catch (error) {
    // After a refused change there is still something to tell the user
    if (problem && error instanceof HttpError) return { answer: null }

    throw error
  }
}

async function checkWeather(state) {
  let weather

  try {
    weather = await getTripWeather(
      state.userId,
      state.ids.tripIds.get(state.answer.tripId)
    )
  } catch (error) {
    if (!(error instanceof HttpError)) throw error

    weather = []
  }

  return {
    hasWeather: true,
    messages: hear(
      state,
      weather.length > 0
        ? `Weather in °C, rainChance in percent: ${JSON.stringify(weather)}. Nothing has been changed yet. Now answer the user's question.`
        : "The weather is not available. Tell the user, and answer as well as you can without it."
    ),
  }
}

// Saves the chat, together with what the user asked to change
async function save(state) {
  const { userId, question, trips, ids, answer, model, problem } = state
  const saveReply = (tx, reply) =>
    saveMessages(tx, userId, { ...question, reply })
  const finish = async (reply, change = null) => ({
    result: {
      messages: await prisma.$transaction((tx) => saveReply(tx, reply)),
      change,
    },
  })
  const giveUp = (reason) =>
    finish(
      `I couldn't make that change, so nothing in your trips is different. ${reason}`
    )

  if (!answer) return giveUp(problem)

  // Only the app may write the list of saved changes
  const reply = String(answer.reply ?? '')
    .replace(/(^|\n)Saved to [^\n]*:\n- [\s\S]*$/, '')
    .trim()

  if (answer.deleteTrip) {
    const trip = trips.find(({ id }) => id === ids.tripIds.get(answer.tripId))

    return trip
      ? finish(
          `To delete ${trip.journeyName}, press Delete Trip below. This can't be undone.`,
          { kind: 'delete', before: null, trip }
        )
      : finish('Which trip would you like to delete?')
  }

  if (!hasRequest(answer)) {
    if (reply) return finish(reply)

    throw new HttpError(
      502,
      'ai_failed',
      "The AI couldn't answer this time. Please try again."
    )
  }

  // The AI gets one chance to correct itself, or to ask the user
  const tryAgain = (reason) => ({
    problem: reason,
    messages: hear(
      state,
      `Nothing was saved. ${reason} If the user's wish is clear, answer again with a complete and correct request. Otherwise change nothing, and tell or ask the user.`
    ),
  })

  if (isPlanMissing(answer) && !problem) {
    return tryAgain(
      'The plan is missing: "changes" needs 3 or 4 activities for every day of the new trip.'
    )
  }

  try {
    const request = await prepareRequest(answer, ids)

    return await prisma.$transaction(async (tx) => {
      const { summary, ...change } = await applyRequest(
        tx,
        userId,
        request,
        model
      )
      const list = summary.map((line) => `- ${line}`).join('\n')
      const messages = await saveReply(
        tx,
        `${reply}\n\nSaved to ${change.trip.journeyName}:\n${list}`.trim()
      )

      return { result: { messages, change } }
    }, TRANSACTION)
  } catch (error) {
    if (!(error instanceof HttpError)) throw error

    return problem ? giveUp(error.message) : tryAgain(error.message)
  }
}

function afterThinking({ answer, ids, hasWeather }) {
  const isWaiting =
    answer?.checkWeather && !hasWeather && ids.tripIds.has(answer.tripId)

  return isWaiting ? 'checkWeather' : 'save'
}

const assistant = new StateGraph(State)
  .addNode('think', think)
  .addNode('checkWeather', checkWeather)
  .addNode('save', save)
  .addEdge(START, 'think')
  .addConditionalEdges('think', afterThinking, ['checkWeather', 'save'])
  .addEdge('checkWeather', 'think')
  .addConditionalEdges('save', ({ result }) => (result ? END : 'think'), [
    'think',
    END,
  ])
  // No checkpointer: the chat itself is all that needs keeping
  .compile()

// Nothing is saved when the AI doesn't answer. Returns the two new messages
// and a change, or null: { kind, before, trip, noteIds }. The kind is 'updated',
// 'created', or 'delete' when the user still has to confirm it.
export async function sendMessage(userId, text) {
  const askedAt = new Date()
  const [history, trips] = await Promise.all([
    listMessages(userId, MAX_SENT_MESSAGES),
    listTrips(userId),
  ])
  const { data, ...ids } = describeTrips(
    trips,
    askedAt.toISOString().slice(0, 10)
  )

  const { result } = await assistant.invoke(
    {
      userId,
      question: { text, askedAt },
      trips,
      ids,
      instructions: getInstructions(data),
      messages: [
        ...history.map(({ role, text }) => ({ role, text })),
        { role: 'user', text },
      ],
    },
    { recursionLimit: MAX_STEPS }
  )

  return result
}
