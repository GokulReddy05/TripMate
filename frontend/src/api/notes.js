import { callApi } from './client'

// Notes are { id, kind, text, isDone, isFromAi }. The kind is 'todo' for things
// to do before the trip, or 'take' for things to pack.
export async function fetchNotes(tripId) {
  return (await callApi(`/trips/${tripId}/notes`)).notes
}

// Returns the saved notes
export async function sendNotes(tripId, notes) {
  const data = await callApi(`/trips/${tripId}/notes`, {
    method: 'POST',
    body: { notes },
  })

  return data.notes
}

export function sendNoteDone(tripId, noteId, isDone) {
  return callApi(`/trips/${tripId}/notes/${noteId}`, {
    method: 'PATCH',
    body: { isDone },
  })
}

export function removeNote(tripId, noteId) {
  return callApi(`/trips/${tripId}/notes/${noteId}`, { method: 'DELETE' })
}

// Ideas from the AI, { kind, text }, which are not saved yet
export async function askForNotes(tripId) {
  const data = await callApi(`/trips/${tripId}/notes/suggestions`, {
    method: 'POST',
  })

  return data.ideas
}
