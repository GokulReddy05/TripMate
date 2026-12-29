import { Router } from 'express'
import {
  getMe,
  getOptions,
  googleCallback,
  googleLogin,
  login,
  logout,
  signup,
} from '../controllers/authController.js'
import { requireLogin } from '../middleware/auth.js'
import { loginLimiter, signupLimiter } from '../middleware/rateLimits.js'
import { validate } from '../middleware/validate.js'
import { loginSchema, signupSchema } from '../schemas/authSchemas.js'

export const authRoutes = Router()

authRoutes.post(
  '/signup',
  validate({ body: signupSchema }),
  signupLimiter,
  signup
)
authRoutes.post('/login', validate({ body: loginSchema }), loginLimiter, login)
authRoutes.post('/logout', logout)
authRoutes.get('/me', requireLogin, getMe)
authRoutes.get('/options', getOptions)
authRoutes.get('/google', googleLogin)
authRoutes.get('/google/callback', googleCallback)
