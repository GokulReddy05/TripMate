import { Router } from 'express'
import {
  getProfile,
  updateProfile,
} from '../controllers/profileController.js'
import { requireLogin } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { profileUpdateSchema } from '../schemas/profileSchemas.js'

export const profileRoutes = Router()

profileRoutes.use(requireLogin)

profileRoutes.get('/', getProfile)
profileRoutes.patch('/', validate({ body: profileUpdateSchema }), updateProfile)
