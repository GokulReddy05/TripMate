import {
  clearLoginCookies,
  readLoginCookies,
  setLoginCookies,
} from '../lib/cookies.js'
import { getUserFromToken, renewSession } from '../services/tokenService.js'
import { HttpError } from './errors.js'

// Lets the request through only for a logged-in user, available as req.user.
// Renews the login when the access token has expired.
export async function requireLogin(req, res, next) {
  // Private data must not be kept by browsers or proxies
  res.set('Cache-Control', 'no-store')

  const { accessToken, refreshToken } = readLoginCookies(req)
  let user = await getUserFromToken(accessToken)

  if (!user) {
    const session = await renewSession(refreshToken)

    if (session) {
      user = await getUserFromToken(session.access_token)
      setLoginCookies(res, session)
    }
  }

  if (!user) {
    clearLoginCookies(res)
    throw new HttpError(401, 'login_required', 'Please log in to continue.')
  }

  req.user = user
  next()
}
