import { Router } from 'express'
import {
  createTrip,
  deleteTrip,
  getTrip,
  listTrips,
  updateTrip,
} from '../controllers/tripController.js'
import { requireLogin } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { tripParamsSchema, tripSchema } from '../schemas/tripSchemas.js'

const params = tripParamsSchema

export const tripRoutes = Router()

tripRoutes.use(requireLogin)

tripRoutes.get('/', listTrips)
tripRoutes.post('/', validate({ body: tripSchema }), createTrip)
tripRoutes.get('/:tripId', validate({ params }), getTrip)
tripRoutes.put('/:tripId', validate({ params, body: tripSchema }), updateTrip)
tripRoutes.delete('/:tripId', validate({ params }), deleteTrip)
