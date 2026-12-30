import * as documentService from '../services/documentService.js'

export async function listDocuments(req, res) {
  res.json({ documents: await documentService.listDocuments(req.user.id) })
}

export async function createDocument(req, res) {
  const document = await documentService.addDocument(
    req.user.id,
    req.body,
    req.file
  )

  res.status(201).json({ document })
}

// Sends the browser on to a private link that soon stops working
export async function openDocument(req, res) {
  res.redirect(
    await documentService.getDocumentLink(req.user.id, req.params.documentId)
  )
}

export async function deleteDocument(req, res) {
  await documentService.deleteDocument(req.user.id, req.params.documentId)

  res.status(204).end()
}
