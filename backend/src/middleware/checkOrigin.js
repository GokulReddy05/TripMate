import { env } from '../config/env.js'
import { HttpError } from './errors.js'

const readOnlyMethods = ['GET', 'HEAD', 'OPTIONS']

// Browsers send Origin with every change, so other websites can't use a
// visitor's login cookies to change their data
export function checkOrigin(req, res, next) {
  if (
    readOnlyMethods.includes(req.method) ||
    env.APP_ORIGINS.includes(req.get('origin'))
  ) {
    next()
    return
  }

  next(new HttpError(403, 'wrong_origin', 'This request is not allowed.'))
}
