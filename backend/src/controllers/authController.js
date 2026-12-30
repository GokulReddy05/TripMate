import { env } from '../config/env.js'
import {
  clearCodeCookie,
  clearLoginCookies,
  readLoginCookies,
  setCodeCookie,
  setGoogleCookie,
  setLoginCookies,
  takeGoogleCookie,
} from '../lib/cookies.js'
import { HttpError } from '../middleware/errors.js'
import {
  getAccount,
  logIn,
  logInWithCode,
  logInWithGoogle,
  signUp,
} from '../services/authService.js'
import {
  getGoogleUser,
  isGoogleReady,
  startGoogleLogin,
} from '../services/googleService.js'
import { endSession } from '../services/sessionService.js'

export async function signup(req, res) {
  const { user, session } = await signUp(req.body)

  setLoginCookies(res, session)
  res.status(201).json({ user })
}

// Answers with the user, or that a two-factor code is needed first
export async function login(req, res) {
  const { user, session, codeToken } = await logIn(req.body)

  if (codeToken) {
    setCodeCookie(res, codeToken)
    res.json({ needsCode: true })
    return
  }

  setLoginCookies(res, session)
  res.json({ user })
}

export async function loginWithCode(req, res) {
  const { user, session } = await logInWithCode(req.user.id, req.body.code)

  clearCodeCookie(res)
  setLoginCookies(res, session)
  res.json({ user })
}

export async function logout(req, res) {
  await endSession(readLoginCookies(req).refreshToken)

  clearLoginCookies(res)
  res.status(204).end()
}

export async function getMe(req, res) {
  const user = await getAccount(req.user.id)

  if (!user) {
    clearLoginCookies(res)
    throw new HttpError(401, 'login_required', 'Please log in to continue.')
  }

  res.json({ user })
}

// Which ways to log in are set up
export function getOptions(req, res) {
  res.json({ google: isGoogleReady })
}

// The address the user has the app open on, if it is one of ours
function getAppOrigin(req) {
  const origin = `${req.protocol}://${req.host}`

  return env.APP_ORIGINS.includes(origin) ? origin : env.APP_ORIGINS[0]
}

// These two are opened as pages, so problems go to the login page, which
// explains the code
export function googleLogin(req, res) {
  const origin = getAppOrigin(req)

  if (!isGoogleReady) {
    res.redirect(`${origin}/login?error=google_not_ready`)
    return
  }

  const { url, secrets } = startGoogleLogin(origin)

  setGoogleCookie(res, secrets)
  res.redirect(url)
}

export async function googleCallback(req, res) {
  const origin = getAppOrigin(req)
  const secrets = takeGoogleCookie(req, res)
  const { code, state, error } = req.query

  if (error === 'access_denied') {
    res.redirect(`${origin}/login?error=google_cancelled`)
    return
  }

  try {
    if (typeof code !== 'string' || !secrets?.state || state !== secrets.state) {
      throw new Error('The answer does not match a login we started')
    }

    const googleUser = await getGoogleUser({ code, secrets, origin })
    const { session, codeToken } = await logInWithGoogle(googleUser)

    if (codeToken) {
      setCodeCookie(res, codeToken)
      res.redirect(`${origin}/login?step=code`)
      return
    }

    setLoginCookies(res, session)
    res.redirect(origin)
  } catch (error) {
    console.error('Google login failed:', error.message)
    res.redirect(`${origin}/login?error=google_failed`)
  }
}
