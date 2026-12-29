import { env } from '../config/env.js'
import {
  clearLoginCookies,
  readLoginCookies,
  setGoogleCookie,
  setLoginCookies,
  takeGoogleCookie,
} from '../lib/cookies.js'
import { HttpError } from '../middleware/errors.js'
import { logIn, logOut, signUp } from '../services/authService.js'
import {
  finishGoogleLogin,
  isGoogleReady,
  startGoogleLogin,
} from '../services/googleService.js'
import { getAccount } from '../services/userService.js'

export async function signup(req, res) {
  const { user, session } = await signUp({
    ...req.body,
    // Already checked against the allowed addresses by checkOrigin
    confirmUrl: `${req.get('origin')}/login`,
  })

  if (!session) {
    res.status(202).json({ user: null, confirmEmail: true })
    return
  }

  setLoginCookies(res, session)
  res.status(201).json({ user, confirmEmail: false })
}

export async function login(req, res) {
  const { user, session } = await logIn(req.body)

  setLoginCookies(res, session)
  res.json({ user })
}

export async function logout(req, res) {
  await logOut(readLoginCookies(req))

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

// The address the user has the app open on, if it is one of ours
function getAppOrigin(req) {
  const origin = `${req.protocol}://${req.host}`

  return env.APP_ORIGINS.includes(origin) ? origin : env.APP_ORIGINS[0]
}

// These two are opened as pages, so problems go to the login page, which
// explains the code
export async function googleLogin(req, res) {
  const origin = getAppOrigin(req)

  try {
    if (!(await isGoogleReady())) {
      res.redirect(`${origin}/login?error=google_not_ready`)
      return
    }

    const { url, secrets } = await startGoogleLogin(origin)

    setGoogleCookie(res, secrets)
    res.redirect(url)
  } catch (error) {
    console.error('Google login could not start:', error.message)
    res.redirect(`${origin}/login?error=google_failed`)
  }
}

export async function googleCallback(req, res) {
  const origin = getAppOrigin(req)
  const secrets = takeGoogleCookie(req, res)
  const { code, error } = req.query

  if (error === 'access_denied') {
    res.redirect(`${origin}/login?error=google_cancelled`)
    return
  }

  try {
    if (typeof code !== 'string' || !secrets) {
      throw new Error('This login was not started in this browser')
    }

    setLoginCookies(res, await finishGoogleLogin({ code, secrets }))
    res.redirect(origin)
  } catch (error) {
    console.error('Google login failed:', error.message)
    res.redirect(`${origin}/login?error=google_failed`)
  }
}
