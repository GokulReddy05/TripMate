import { Router } from 'express'
import {
  createItinerary,
  createMessage,
  deleteMessages,
  getItineraries,
  getMessages,
  getStatus,
} from '../controllers/aiController.js'
import { requireLogin } from '../middleware/auth.js'
import { aiLimiter, chatLimiter } from '../middleware/rateLimits.js'
import { validate } from '../middleware/validate.js'
import { itineraryRequestSchema, messageSchema } from '../schemas/aiSchemas.js'

export const aiRoutes = Router()

aiRoutes.get('/status', getStatus)

aiRoutes.use(requireLogin)

aiRoutes.get('/itineraries', getItineraries)
aiRoutes.post(
  '/itineraries',
  validate({ body: itineraryRequestSchema }),
  aiLimiter,
  createItinerary
)

// The user's chat with the assistant
aiRoutes.get('/messages', getMessages)
aiRoutes.post(
  '/messages',
  validate({ body: messageSchema }),
  chatLimiter,
  createMessage
)
aiRoutes.delete('/messages', deleteMessages)
