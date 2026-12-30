import { Router } from 'express'
import {
  createMemory,
  deleteMemory,
  listMemories,
  updateMemory,
} from '../controllers/memoryController.js'
import { requireLogin } from '../middleware/auth.js'
import { photoLimiter } from '../middleware/rateLimits.js'
import { readPhoto } from '../middleware/upload.js'
import { validate } from '../middleware/validate.js'
import {
  memoryParamsSchema,
  memorySchema,
  newMemorySchema,
} from '../schemas/memorySchemas.js'

const params = memoryParamsSchema

export const memoryRoutes = Router()

memoryRoutes.use(requireLogin)

memoryRoutes.get('/', listMemories)
memoryRoutes.post(
  '/',
  photoLimiter,
  readPhoto,
  validate({ body: newMemorySchema }),
  createMemory
)
memoryRoutes.put(
  '/:memoryId',
  validate({ params, body: memorySchema }),
  updateMemory
)
memoryRoutes.delete('/:memoryId', validate({ params }), deleteMemory)
