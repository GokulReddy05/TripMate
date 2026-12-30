import { callApi } from './client'

// Documents are { id, tripId, type, name, mimeType, sizeBytes, expiresOn }
export async function fetchDocuments(tripId) {
  return (await callApi(`/trips/${tripId}/documents`)).documents
}

// Those with an expiry date, of all trips that aren't over
export async function fetchExpiringDocuments() {
  return (await callApi('/documents/expiring')).documents
}

// Returns the saved document
export async function uploadDocument(tripId, { file, type, name, expiresOn }) {
  const form = new FormData()
  form.append('type', type)
  form.append('name', name)
  if (expiresOn) form.append('expiresOn', expiresOn)
  form.append('file', file)

  const data = await callApi(`/trips/${tripId}/documents`, {
    method: 'POST',
    body: form,
  })

  return data.document
}

export function removeDocument(tripId, documentId) {
  return callApi(`/trips/${tripId}/documents/${documentId}`, {
    method: 'DELETE',
  })
}

// Opens the file for its owner only, through a link that lasts one minute
export function getDocumentUrl({ tripId, id }) {
  return `/api/trips/${tripId}/documents/${id}/file`
}
