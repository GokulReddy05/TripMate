import * as noteService from '../services/noteService.js'

export async function listNotes(req, res) {
  res.json({ notes: await noteService.listNotes(req.user.id, req.params.tripId) })
}

export async function createNotes(req, res) {
  const notes = await noteService.createNotes(
    req.user.id,
    req.params.tripId,
    req.body.notes
  )

  res.status(201).json({ notes })
}

export async function updateNote(req, res) {
  await noteService.setNoteDone(req.user.id, req.params, req.body.isDone)

  res.status(204).end()
}

export async function deleteNote(req, res) {
  await noteService.deleteNote(req.user.id, req.params)

  res.status(204).end()
}

export async function suggestNotes(req, res) {
  res.json({
    ideas: await noteService.suggestNotes(req.user.id, req.params.tripId),
  })
}
