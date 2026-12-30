import {
  clearLoginCookies,
  readCodeCookie,
  readLoginCookies,
  setAccessCookie,
} from '../lib/cookies.js'
import { readAccessToken, readCodeToken } from '../lib/tokens.js'
import { renewAccess } from '../services/sessionService.js'
import { HttpError } from './errors.js'

// Lets the request through only for a logged-in user, available as req.user.
// Renews the login when the access token has expired.
export async function requireLogin(req, res, next) {
  // Private data must not be kept by browsers or proxies
  res.set('Cache-Control', 'no-store')

  const { accessToken, refreshToken } = readLoginCookies(req)
  let userId = await readAccessToken(accessToken)

  if (!userId) {
    const renewed = await renewAccess(refreshToken)

    if (renewed) {
      userId = renewed.userId
      setAccessCookie(res, renewed.access)
    }
  }

  if (!userId) {
    clearLoginCookies(res)
    throw new HttpError(401, 'login_required', 'Please log in to continue.')
  }

  req.user = { id: userId }
  next()
}

// For the second step of a login: the password or Google was right, and the
// code is still missing
export async function requireFirstStep(req, res, next) {
  const userId = await readCodeToken(readCodeCookie(req))

  if (!userId) {
    throw new HttpError(
      401,
      'login_expired',
      'This took too long. Please log in again.'
    )
  }

  req.user = { id: userId }
  next()
}
