import { Router } from 'express'
import {
  createNotes,
  deleteNote,
  listNotes,
  suggestNotes,
  updateNote,
} from '../controllers/noteController.js'
import {
  createTrip,
  deleteTrip,
  getTrip,
  getWeather,
  listTrips,
  updateChecklist,
  updateTrip,
} from '../controllers/tripController.js'
import { requireLogin } from '../middleware/auth.js'
import { aiLimiter } from '../middleware/rateLimits.js'
import { validate } from '../middleware/validate.js'
import {
  newNotesSchema,
  noteDoneSchema,
  noteParamsSchema,
} from '../schemas/noteSchemas.js'
import {
  checklistSchema,
  newTripSchema,
  tripParamsSchema,
  tripSchema,
} from '../schemas/tripSchemas.js'

const params = tripParamsSchema

export const tripRoutes = Router()

tripRoutes.use(requireLogin)

tripRoutes.get('/', listTrips)
tripRoutes.post('/', validate({ body: newTripSchema }), createTrip)
tripRoutes.get('/:tripId', validate({ params }), getTrip)
tripRoutes.put('/:tripId', validate({ params, body: tripSchema }), updateTrip)
tripRoutes.delete('/:tripId', validate({ params }), deleteTrip)
tripRoutes.get('/:tripId/weather', validate({ params }), getWeather)
tripRoutes.put(
  '/:tripId/checklist',
  validate({ params, body: checklistSchema }),
  updateChecklist
)

// What to do before the trip and what to take
tripRoutes.get('/:tripId/notes', validate({ params }), listNotes)
tripRoutes.post(
  '/:tripId/notes',
  validate({ params, body: newNotesSchema }),
  createNotes
)
tripRoutes.post(
  '/:tripId/notes/suggestions',
  validate({ params }),
  aiLimiter,
  suggestNotes
)
tripRoutes.patch(
  '/:tripId/notes/:noteId',
  validate({ params: noteParamsSchema, body: noteDoneSchema }),
  updateNote
)
tripRoutes.delete(
  '/:tripId/notes/:noteId',
  validate({ params: noteParamsSchema }),
  deleteNote
)
