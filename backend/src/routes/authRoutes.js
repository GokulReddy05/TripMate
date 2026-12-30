import { Router } from 'express'
import {
  getMe,
  getOptions,
  googleCallback,
  googleLogin,
  login,
  loginWithCode,
  logout,
  signup,
} from '../controllers/authController.js'
import { requireFirstStep, requireLogin } from '../middleware/auth.js'
import {
  loginLimiter,
  secretLimiter,
  signupLimiter,
} from '../middleware/rateLimits.js'
import { validate } from '../middleware/validate.js'
import {
  codeSchema,
  loginSchema,
  signupSchema,
} from '../schemas/authSchemas.js'

export const authRoutes = Router()

authRoutes.post(
  '/signup',
  validate({ body: signupSchema }),
  signupLimiter,
  signup
)
authRoutes.post('/login', validate({ body: loginSchema }), loginLimiter, login)
authRoutes.post(
  '/login/code',
  requireFirstStep,
  validate({ body: codeSchema }),
  secretLimiter,
  loginWithCode
)
authRoutes.post('/logout', logout)
authRoutes.get('/me', requireLogin, getMe)
authRoutes.get('/options', getOptions)
authRoutes.get('/google', googleLogin)
authRoutes.get('/google/callback', googleCallback)
