import { Router } from 'express'
import {
  changePassword,
  confirmTwoFactor,
  endOtherSessions,
  getSecurity,
  startTwoFactor,
  stopTwoFactor,
} from '../controllers/securityController.js'
import { requireLogin } from '../middleware/auth.js'
import { secretLimiter } from '../middleware/rateLimits.js'
import { validate } from '../middleware/validate.js'
import {
  codeSchema,
  confirmPasswordSchema,
  newPasswordSchema,
} from '../schemas/authSchemas.js'

export const securityRoutes = Router()

securityRoutes.use(requireLogin)

securityRoutes.get('/', getSecurity)
securityRoutes.put(
  '/password',
  validate({ body: newPasswordSchema }),
  secretLimiter,
  changePassword
)
securityRoutes.delete('/other-sessions', endOtherSessions)
securityRoutes.post(
  '/two-factor',
  validate({ body: confirmPasswordSchema }),
  secretLimiter,
  startTwoFactor
)
securityRoutes.post(
  '/two-factor/confirm',
  validate({ body: codeSchema }),
  secretLimiter,
  confirmTwoFactor
)
securityRoutes.delete(
  '/two-factor',
  validate({ body: codeSchema }),
  secretLimiter,
  stopTwoFactor
)
