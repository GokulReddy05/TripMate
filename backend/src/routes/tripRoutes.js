import { Router } from 'express'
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
import { validate } from '../middleware/validate.js'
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
