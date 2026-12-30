import { isProduction } from '../config/env.js'
import { CODE_TOKEN_SECONDS } from './tokens.js'

const ACCESS_COOKIE = 'tripmate_access'
const REFRESH_COOKIE = 'tripmate_refresh'
const GOOGLE_COOKIE = 'tripmate_google'
const CODE_COOKIE = 'tripmate_code'
const TEN_MINUTES = 10 * 60 * 1000

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: '/',
}
const googleCookieOptions = { ...cookieOptions, path: '/api/auth/google' }
const codeCookieOptions = { ...cookieOptions, path: '/api/auth/login/code' }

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

// Remembers who still has to enter a two-factor code. Not a login yet.
export function setCodeCookie(res, token) {
  res.cookie(CODE_COOKIE, token, {
    ...codeCookieOptions,
    maxAge: CODE_TOKEN_SECONDS * 1000,
  })
}

export const readCodeCookie = (req) => req.cookies[CODE_COOKIE]

export function clearCodeCookie(res) {
  res.clearCookie(CODE_COOKIE, codeCookieOptions)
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
