import * as memoryService from '../services/memoryService.js'

export async function listMemories(req, res) {
  res.json({ memories: await memoryService.listMemories(req.user.id) })
}

export async function createMemory(req, res) {
  const memory = await memoryService.addMemory(
    req.user.id,
    req.body,
    req.file
  )

  res.status(201).json({ memory })
}

export async function updateMemory(req, res) {
  await memoryService.updateMemory(
    req.user.id,
    req.params.memoryId,
    req.body
  )

  res.status(204).end()
}

export async function deleteMemory(req, res) {
  await memoryService.deleteMemory(req.user.id, req.params.memoryId)

  res.status(204).end()
}
