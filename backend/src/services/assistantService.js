import { END, START, StateGraph, StateSchema } from '@langchain/langgraph'
import { z } from 'zod'
import { askForData } from '../lib/ai.js'
import { guessCurrency } from '../lib/currency.js'
import { prisma } from '../lib/prisma.js'
import { HttpError } from '../middleware/errors.js'
import {
  answerSchema,
  describeTrips,
  getInstructions,
} from './assistantPrompt.js'
import { listMessages, saveMessages } from './chatService.js'
import { findFlights } from './flightService.js'
import { findHotels } from './hotelService.js'
import { describeCompared, describeNothing } from './nearbyDates.js'
import { getProfile } from './profileService.js'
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
// five: the first, and one after the weather, hotels, flights and a refused
// change
const MAX_STEPS = 12
// How many hotels or flights the AI can choose from, and the user gets to see
const MAX_SENT = 12
const MAX_SHOWN = 6
// Changing a trip takes more steps than the usual 5 seconds may allow
const TRANSACTION = { timeout: 15_000 }

const State = new StateSchema({
  // Set at the start
  userId: z.string(),
  // For prices, unless the user asks for another one
  currency: z.string(),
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
  hasFlights: z.boolean().default(false),
  // { stay, hotels } and { search, flights }, when some were found
  foundHotels: z.any(),
  foundFlights: z.any(),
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

async function think(state) {
  const { instructions, messages, question, problem } = state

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

    // What was found is useful without the AI's opinion too
    if (
      (state.foundHotels || state.foundFlights) &&
      error instanceof HttpError
    ) {
      const isOtherDates = [state.foundHotels, state.foundFlights].some(
        (found) => found?.compared
      )

      const isEmpty = !state.foundHotels && state.foundFlights?.isDown

      return {
        answer: {
          reply: isEmpty
            ? 'The flight search is not answering right now. You can look on Google Flights with the button below.'
            : isOtherDates
            ? 'Here is what I found. I also looked at the days around yours, so check the dates shown above each list.'
            : 'Here is what I found for your dates.',
        },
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

// What a search takes from the trip and the user when the AI leaves it out
function getSearchContext({ trips, ids, answer, currency }) {
  const trip = trips.find(({ id }) => id === ids.tripIds.get(answer.tripId))

  return { trip, currency }
}

// The AI only chooses from what was really found, by short ids such as h1
async function checkHotels(state) {
  let found
  let news

  try {
    found = await findHotels(state.answer.hotelSearch, getSearchContext(state))
    const hotels = found.hotels.slice(0, MAX_SENT)

    news =
      hotels.length > 0
        ? `Hotels with a price right now, ${JSON.stringify(found.stay)}: ${JSON.stringify(
            // Links and photos are only for the user
            hotels.map(({ image: _image, url: _url, ...hotel }, index) => ({
              id: `h${index + 1}`,
              ...hotel,
            }))
          )}. Put the ids of the 3 to 6 that fit best in "hotelIds", best first. The app shows them as cards with photo, price and link.${describeCompared(found, found.asked, 'hotels')}${
            found.isMoved
              ? ` The dates ${JSON.stringify(found.asked)} are not inside the trip, so the app searched inside it. Tell the user, and that they can ask for a stay outside the trip.`
              : ''
          }`
        : `${describeNothing('hotels', found.stay, found)} Say so, and suggest what to change, such as the price or the place.`
  } catch (error) {
    if (!(error instanceof HttpError)) throw error

    news = `No hotels could be searched. ${error.message} Tell the user, or ask for what is missing. Don't name hotels as if they were available.`
  }

  return {
    hasHotels: true,
    foundHotels: found?.hotels.length > 0 ? found : null,
    messages: hear(state, `${news} Now answer the user's question.`),
  }
}

async function checkFlights(state) {
  let found
  let news

  try {
    found = await findFlights(
      state.answer.flightSearch,
      getSearchContext(state)
    )
    const flights = found.flights.slice(0, MAX_SENT)

    news = found.isDown
      ? 'The flight search with prices is not answering right now. The app shows a button below your answer that opens Google Flights with these airports and dates. Say both in one or two sentences. Don\'t name flights or prices as if they were available.'
      : flights.length > 0
        ? `Flights with a price right now, ${JSON.stringify(found.search)}. Prices are for all passengers together, times are local: ${JSON.stringify(
            flights.map(({ url: _url, ...flight }, index) => ({
              id: `f${index + 1}`,
              ...flight,
            }))
          )}. Check that the cities and countries are the ones the user means. If not, show none and ask. Otherwise put the ids of the 3 to 6 that fit best in "flightIds", best first. The app shows them as cards with times, price and link.${describeCompared(found, found.asked, 'flights')}`
        : `${describeNothing('flights', found.search, found)} Say so, and suggest what to change, such as another airport nearby.`
  } catch (error) {
    if (!(error instanceof HttpError)) throw error

    news = `No flights could be searched. ${error.message} Tell the user, or ask for what is missing. Don't name flights or prices as if they were available.`
  }

  return {
    hasFlights: true,
    // Without an answer, the user still gets a link for these dates
    foundFlights: found?.flights.length > 0 || found?.isDown ? found : null,
    messages: hear(state, `${news} Now answer the user's question.`),
  }
}

// What the user gets to see: the AI's choice, or else the best matches
function choose(list, chosenIds) {
  const chosen = [...new Set(chosenIds ?? [])]
    .map((id) => list[Number(String(id).slice(1)) - 1])
    .filter(Boolean)

  return (chosen.length > 0 ? chosen : list).slice(0, MAX_SHOWN)
}

function getFound({ foundHotels, foundFlights, answer }) {
  // No ids at all means that the flights go to another place than was meant
  const areWrong = answer?.flightIds?.length === 0 && !foundFlights?.isDown

  return {
    hotels: foundHotels
      ? {
          stay: foundHotels.stay,
          hotels: choose(foundHotels.hotels, answer?.hotelIds),
        }
      : null,
    flights:
      foundFlights && !areWrong
        ? {
            search: foundFlights.search,
            flights: choose(foundFlights.flights, answer?.flightIds),
          }
        : null,
  }
}

// Saves the chat, together with what the user asked to change
async function save(state) {
  const { userId, question, trips, ids, answer, model, problem } = state
  const found = getFound(state)
  const saveReply = (tx, reply) =>
    saveMessages(tx, userId, { ...question, reply })
  const finish = async (reply, change = null) => ({
    result: {
      messages: await prisma.$transaction((tx) => saveReply(tx, reply)),
      change,
      ...found,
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

      return { result: { messages, change, ...found } }
    }, TRANSACTION)
  } catch (error) {
    if (!(error instanceof HttpError)) throw error

    return problem ? giveUp(error.message) : tryAgain(error.message)
  }
}

// Flights and hotels asked for together are both looked up before the AI goes on
function afterHotels({ answer, hasFlights }) {
  return answer.flightSearch?.wanted && !hasFlights ? 'checkFlights' : 'think'
}

function afterThinking({ answer, ids, hasWeather, hasHotels, hasFlights }) {
  if (answer?.hotelSearch?.wanted && !hasHotels) return 'checkHotels'
  if (answer?.flightSearch?.wanted && !hasFlights) return 'checkFlights'

  const needsWeather =
    answer?.checkWeather && !hasWeather && ids.tripIds.has(answer.tripId)

  return needsWeather ? 'checkWeather' : 'save'
}

const assistant = new StateGraph(State)
  .addNode('think', think)
  .addNode('checkWeather', checkWeather)
  .addNode('checkHotels', checkHotels)
  .addNode('checkFlights', checkFlights)
  .addNode('save', save)
  .addEdge(START, 'think')
  .addConditionalEdges('think', afterThinking, [
    'checkWeather',
    'checkHotels',
    'checkFlights',
    'save',
  ])
  .addEdge('checkWeather', 'think')
  .addConditionalEdges('checkHotels', afterHotels, ['checkFlights', 'think'])
  .addEdge('checkFlights', 'think')
  .addConditionalEdges('save', ({ result }) => (result ? END : 'think'), [
    'think',
    END,
  ])
  // No checkpointer: the chat itself is all that needs keeping
  .compile()

// Nothing is saved when the AI doesn't answer. Returns the two new messages,
// the hotels and flights that were found, { stay, hotels } and
// { search, flights } or null, and a change, or null:
// { kind, before, trip, noteIds }. The kind is 'updated', 'created', or
// 'delete' when the user still has to confirm it.
export async function sendMessage(userId, { text, timeZone }) {
  const askedAt = new Date()
  const [history, trips, { homeCity, ...settings }] = await Promise.all([
    listMessages(userId, MAX_SENT_MESSAGES),
    listTrips(userId),
    getProfile(userId),
  ])
  const { data, ...ids } = describeTrips(
    trips,
    askedAt.toISOString().slice(0, 10)
  )

  const { result } = await assistant.invoke(
    {
      userId,
      // What the user chose, or else what fits where they are
      currency:
        settings.currency || guessCurrency(settings.timeZone || timeZone),
      question: { text, askedAt },
      trips,
      ids,
      instructions: getInstructions({ homeCity, ...data }),
      messages: [
        ...history.map(({ role, text }) => ({ role, text })),
        { role: 'user', text },
      ],
    },
    { recursionLimit: MAX_STEPS }
  )

  return result
}
