import { isProduction } from '../config/env.js'

const ACCESS_COOKIE = 'tripmate_access'
const REFRESH_COOKIE = 'tripmate_refresh'
const GOOGLE_COOKIE = 'tripmate_google'
const TEN_MINUTES = 10 * 60 * 1000

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: '/',
}
const googleCookieOptions = { ...cookieOptions, path: '/api/auth/google' }

export function readLoginCookies(req) {
  return {
    accessToken: req.cookies[ACCESS_COOKIE],
    refreshToken: req.cookies[REFRESH_COOKIE],
  }
}

export function setAccessCookie(res, { accessToken, accessSeconds }) {
  res.cookie(ACCESS_COOKIE, accessToken, {
    ...cookieOptions,
    maxAge: accessSeconds * 1000,
  })
}

export function setLoginCookies(res, session) {
  setAccessCookie(res, session)
  res.cookie(REFRESH_COOKIE, session.refreshToken, {
    ...cookieOptions,
    expires: session.expiresAt,
  })
}

export function clearLoginCookies(res) {
  res.clearCookie(ACCESS_COOKIE, cookieOptions)
  res.clearCookie(REFRESH_COOKIE, cookieOptions)
}

// Remembers a started Google login until Google sends the user back
export function setGoogleCookie(res, secrets) {
  res.cookie(GOOGLE_COOKIE, JSON.stringify(secrets), {
    ...googleCookieOptions,
    maxAge: TEN_MINUTES,
  })
}

// Can be used once, so it is cleared as it is read
export function takeGoogleCookie(req, res) {
  res.clearCookie(GOOGLE_COOKIE, googleCookieOptions)

  try {
    return JSON.parse(req.cookies[GOOGLE_COOKIE])
  } catch {
    return null
  }
}
