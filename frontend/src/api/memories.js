import { callApi } from './client'

// Photos of all trips, oldest first: { id, tripId, url, width, height, caption,
// takenOn, latitude, longitude, isFavorite }. The url works for one hour.
export async function fetchMemories() {
  return (await callApi('/memories')).memories
}

// photo comes from preparePhoto. Returns the saved photo.
export async function uploadMemory(tripId, photo) {
  const { file, latitude, longitude, ...rest } = photo
  const form = new FormData()

  for (const [name, value] of Object.entries({ tripId, ...rest })) {
    form.append(name, value)
  }

  if (latitude !== null) {
    form.append('latitude', latitude)
    form.append('longitude', longitude)
  }

  form.append('file', file, 'photo.jpg')

  return (await callApi('/memories', { method: 'POST', body: form })).memory
}

export function changeMemory(memoryId, changes) {
  const { caption, takenOn, latitude, longitude, isFavorite } = changes

  return callApi(`/memories/${memoryId}`, {
    method: 'PUT',
    body: { caption, takenOn, latitude, longitude, isFavorite },
  })
}

export function removeMemory(memoryId) {
  return callApi(`/memories/${memoryId}`, { method: 'DELETE' })
}
