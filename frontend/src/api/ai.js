import { callApi } from './client'
import { fromApi, toApiDestination } from './trips'

const MAX_DAYS_AT_ONCE = 14

export async function fetchIsAiReady() {
  return (await callApi('/ai/status')).ready
}

// Asks for ideas for the empty days first, or for every day when none is
// empty. Returns the AI's answer: { id, destination, days, createdAt }.
export async function askForIdeas({ destination, travelType, wishes, days }) {
  const emptyDays = days.filter((day) => day.activities.length === 0)
  const daysToPlan = (emptyDays.length > 0 ? emptyDays : days).slice(
    0,
    MAX_DAYS_AT_ONCE
  )
  const { name, country } = toApiDestination(destination)

  const data = await callApi('/ai/itineraries', {
    method: 'POST',
    body: {
      destination: { name, country },
      travelType,
      wishes,
      days: daysToPlan.map(({ date, activities }) => ({
        date,
        // Notes can be private, so they are never sent
        activities: activities.map(({ category, title, time }) => ({
          category,
          title,
          time: time ?? '',
        })),
      })),
      alreadyPlanned: days
        .filter((day) => !daysToPlan.includes(day))
        .flatMap((day) => day.activities.map((activity) => activity.title))
        .slice(0, 500),
    },
  })

  return data.itinerary
}

// Earlier answers, newest first
export async function fetchItineraries() {
  return (await callApi('/ai/itineraries')).itineraries
}

export async function fetchMessages() {
  return (await callApi('/ai/messages')).messages
}

// Returns the saved question and its answer. When the user asked for a change,
// `change` has its kind ('updated', 'created', or 'delete' when the user still
// has to confirm it), the trip, how an updated trip was before, and the ids of
// new notes.
export async function sendMessage(text) {
  const data = await callApi('/ai/messages', { method: 'POST', body: { text } })

  return {
    messages: data.messages,
    change: data.change && {
      kind: data.change.kind,
      before: data.change.before && fromApi(data.change.before),
      trip: fromApi(data.change.trip),
      noteIds: data.change.noteIds ?? [],
    },
  }
}

export function removeMessages() {
  return callApi('/ai/messages', { method: 'DELETE' })
}
