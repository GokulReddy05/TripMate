import { isAiReady } from '../lib/gemini.js'
import {
  clearMessages,
  listMessages,
  sendMessage,
} from '../services/assistantService.js'
import {
  listItineraries,
  suggestItinerary,
} from '../services/itineraryService.js'

// Lets the app hide AI buttons until AI is set up
export function getStatus(req, res) {
  res.json({ ready: isAiReady })
}

export async function createItinerary(req, res) {
  const itinerary = await suggestItinerary(req.user.id, req.body)

  res.status(201).json({ itinerary })
}

export async function getItineraries(req, res) {
  res.json({ itineraries: await listItineraries(req.user.id) })
}

export async function getMessages(req, res) {
  res.json({ messages: await listMessages(req.user.id) })
}

export async function createMessage(req, res) {
  const messages = await sendMessage(req.user.id, req.body.text)

  res.status(201).json({ messages })
}

export async function deleteMessages(req, res) {
  await clearMessages(req.user.id)

  res.status(204).end()
}
