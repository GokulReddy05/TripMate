import { Router } from 'express'
import { authRoutes } from './authRoutes.js'
import { healthRoutes } from './healthRoutes.js'
import { profileRoutes } from './profileRoutes.js'
import { tripRoutes } from './tripRoutes.js'

export const apiRoutes = Router()

apiRoutes.use('/health', healthRoutes)
apiRoutes.use('/auth', authRoutes)
apiRoutes.use('/profile', profileRoutes)
apiRoutes.use('/trips', tripRoutes)
