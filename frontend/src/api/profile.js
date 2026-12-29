import { callApi } from './client'

export async function fetchProfile() {
  return (await callApi('/profile')).profile
}

export async function sendProfile(changes) {
  const data = await callApi('/profile', { method: 'PATCH', body: changes })

  return data.profile
}

export function sendSavedPlace(placeId, isSaved) {
  return callApi(`/profile/saved-places/${placeId}`, {
    method: isSaved ? 'PUT' : 'DELETE',
  })
}

export function removeAllData() {
  return callApi('/profile/data', { method: 'DELETE' })
}
