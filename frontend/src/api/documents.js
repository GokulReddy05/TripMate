import { callApi } from './client'

// Documents are { id, tripId, type, name, mimeType, sizeBytes, expiresOn }.
// Passports and visas have no tripId, because they are for every trip.
export async function fetchDocuments() {
  return (await callApi('/documents')).documents
}

// Returns the saved document
export async function uploadDocument({ file, type, name, tripId, expiresOn }) {
  const form = new FormData()
  form.append('type', type)
  form.append('name', name)
  if (tripId) form.append('tripId', tripId)
  if (expiresOn) form.append('expiresOn', expiresOn)
  form.append('file', file)

  return (await callApi('/documents', { method: 'POST', body: form })).document
}

export function removeDocument(documentId) {
  return callApi(`/documents/${documentId}`, { method: 'DELETE' })
}

// Opens the file for its owner only, through a link that lasts one minute
export function getDocumentUrl(documentId) {
  return `/api/documents/${documentId}/file`
}
