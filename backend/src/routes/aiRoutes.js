import { Router } from 'express'
import { createItinerary, getStatus } from '../controllers/aiController.js'
import { requireLogin } from '../middleware/auth.js'
import { aiLimiter } from '../middleware/rateLimits.js'
import { validate } from '../middleware/validate.js'
import { itineraryRequestSchema } from '../schemas/aiSchemas.js'

export const aiRoutes = Router()

aiRoutes.get('/status', getStatus)
aiRoutes.post(
  '/itinerary',
  requireLogin,
  validate({ body: itineraryRequestSchema }),
  aiLimiter,
  createItinerary
)
