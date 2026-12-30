import { Router } from 'express'
import {
  deleteData,
  getPassportNumber,
  getProfile,
  removePlace,
  savePlace,
  updateProfile,
} from '../controllers/profileController.js'
import { requireLogin } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import {
  profileUpdateSchema,
  savedPlaceParamsSchema,
} from '../schemas/profileSchemas.js'

const params = savedPlaceParamsSchema

export const profileRoutes = Router()

profileRoutes.use(requireLogin)

profileRoutes.get('/', getProfile)
profileRoutes.get('/passport-number', getPassportNumber)
profileRoutes.patch('/', validate({ body: profileUpdateSchema }), updateProfile)
profileRoutes.delete('/data', deleteData)
profileRoutes.put('/saved-places/:placeId', validate({ params }), savePlace)
profileRoutes.delete('/saved-places/:placeId', validate({ params }), removePlace)
