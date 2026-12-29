import { isAiReady } from '../lib/gemini.js'
import { suggestItinerary } from '../services/itineraryService.js'

// Lets the app hide AI buttons until AI is set up
export function getStatus(req, res) {
  res.json({ ready: isAiReady })
}

export async function createItinerary(req, res) {
  res.json({ days: await suggestItinerary(req.body) })
}
