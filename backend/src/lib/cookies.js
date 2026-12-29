import { isProduction } from '../config/env.js'

const ACCESS_COOKIE = 'tripmate_access'
const REFRESH_COOKIE = 'tripmate_refresh'
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: '/',
}

export function readLoginCookies(req) {
  return {
    accessToken: req.cookies[ACCESS_COOKIE],
    refreshToken: req.cookies[REFRESH_COOKIE],
  }
}

export function setLoginCookies(res, session) {
  res.cookie(ACCESS_COOKIE, session.access_token, {
    ...cookieOptions,
    maxAge: session.expires_in * 1000,
  })
  res.cookie(REFRESH_COOKIE, session.refresh_token, {
    ...cookieOptions,
    maxAge: THIRTY_DAYS,
  })
}

export function clearLoginCookies(res) {
  res.clearCookie(ACCESS_COOKIE, cookieOptions)
  res.clearCookie(REFRESH_COOKIE, cookieOptions)
}
