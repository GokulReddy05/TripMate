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
import { findHotels } from './hotelService.js'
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
// four: the first, and one after the weather, hotels and a refused change
const MAX_STEPS = 10
// How many hotels the AI can choose from, and how many the user gets to see
const MAX_SENT_HOTELS = 12
const MAX_SHOWN_HOTELS = 6
// Changing a trip takes more steps than the usual 5 seconds may allow
const TRANSACTION = { timeout: 15_000 }

const State = new StateSchema({
  // Set at the start
  userId: z.string(),
  timeZone: z.string(),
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
  hasHotels: z.boolean().default(false),
  // { stay, hotels }, when some were found
  found: z.any(),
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

async function think({ instructions, messages, question, problem, found }) {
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

    // Hotels are useful without the AI's opinion too
    if (found && error instanceof HttpError) {
      return {
        answer: { reply: 'Here are hotels with a price for your dates.' },
      }
    }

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

// The AI only chooses from what was really found, by short ids such as h1
async function checkHotels(state) {
  const { trips, ids, answer, timeZone } = state
  const trip = trips.find(({ id }) => id === ids.tripIds.get(answer.tripId))
  let found
  let news

  try {
    found = await findHotels(answer.hotelSearch, { trip, timeZone })
    const hotels = found.hotels.slice(0, MAX_SENT_HOTELS)

    news =
      hotels.length > 0
        ? `Hotels with a price right now, ${JSON.stringify(found.stay)}: ${JSON.stringify(
            // Links and photos are only for the user
            hotels.map(({ image: _image, url: _url, ...hotel }, index) => ({
              id: `h${index + 1}`,
              ...hotel,
            }))
          )}. Put the ids of the 3 to 6 that fit best in "hotelIds", best first. The app shows them as cards with photo, price and link.`
        : `No hotels were found for ${JSON.stringify(found.stay)}. Say so, and suggest what to change, such as the price or the dates.`
  } catch (error) {
    if (!(error instanceof HttpError)) throw error

    news = `No hotels could be searched. ${error.message} Tell the user, or ask for what is missing. Don't name hotels as if they were available.`
  }

  return {
    hasHotels: true,
    found: found?.hotels.length > 0 ? found : null,
    messages: hear(state, `${news} Now answer the user's question.`),
  }
}

// What the user gets to see: the AI's choice, or else the best matches
function chooseHotels({ found, answer }) {
  if (!found) return null

  const chosen = [...new Set(answer?.hotelIds ?? [])]
    .map((id) => found.hotels[Number(String(id).slice(1)) - 1])
    .filter(Boolean)

  return {
    stay: found.stay,
    hotels: (chosen.length > 0 ? chosen : found.hotels).slice(
      0,
      MAX_SHOWN_HOTELS
    ),
  }
}

// Saves the chat, together with what the user asked to change
async function save(state) {
  const { userId, question, trips, ids, answer, model, problem } = state
  const hotels = chooseHotels(state)
  const saveReply = (tx, reply) =>
    saveMessages(tx, userId, { ...question, reply })
  const finish = async (reply, change = null) => ({
    result: {
      messages: await prisma.$transaction((tx) => saveReply(tx, reply)),
      change,
      hotels,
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

      return { result: { messages, change, hotels } }
    }, TRANSACTION)
  } catch (error) {
    if (!(error instanceof HttpError)) throw error

    return problem ? giveUp(error.message) : tryAgain(error.message)
  }
}

function afterThinking({ answer, ids, hasWeather, hasHotels }) {
  if (answer?.hotelSearch?.wanted && !hasHotels) return 'checkHotels'

  const needsWeather =
    answer?.checkWeather && !hasWeather && ids.tripIds.has(answer.tripId)

  return needsWeather ? 'checkWeather' : 'save'
}

const assistant = new StateGraph(State)
  .addNode('think', think)
  .addNode('checkWeather', checkWeather)
  .addNode('checkHotels', checkHotels)
  .addNode('save', save)
  .addEdge(START, 'think')
  .addConditionalEdges('think', afterThinking, [
    'checkWeather',
    'checkHotels',
    'save',
  ])
  .addEdge('checkWeather', 'think')
  .addEdge('checkHotels', 'think')
  .addConditionalEdges('save', ({ result }) => (result ? END : 'think'), [
    'think',
    END,
  ])
  // No checkpointer: the chat itself is all that needs keeping
  .compile()

// Nothing is saved when the AI doesn't answer. Returns the two new messages,
// the hotels that were found, { stay, hotels } or null, and a change, or null: { kind, before, trip, noteIds }. The kind is 'updated',
// 'created', or 'delete' when the user still has to confirm it.
export async function sendMessage(userId, { text, timeZone }) {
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
      timeZone,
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
