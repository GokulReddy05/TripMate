import { env } from '../config/env.js'
import { createAuthClient, tokenClient } from '../lib/supabase.js'
import { HttpError } from '../middleware/errors.js'

// An outage must not look like a bad login, or it would log everyone out
export function throwIfUnavailable(error) {
  const { status } = error

  if (!error.__isAuthError || !status || status === 429 || status >= 500) {
    // An invalid token is found without asking Supabase, so it may lack a status
    if (error.name === 'AuthInvalidJwtError') return

    console.error('Supabase login check failed:', error.name, status)
    throw new HttpError(
      503,
      'login_unavailable',
      'Login is unavailable right now. Please try again soon.'
    )
  }
}

// Returns the user for a valid access token, or null
export async function getUserFromToken(accessToken) {
  if (!accessToken) return null

  const { data, error } = await tokenClient.auth
    .getClaims(accessToken)
    .catch((error) => ({ data: null, error }))

  if (error) {
    throwIfUnavailable(error)
    return null
  }

  const { claims } = data

  if (
    claims.iss !== `${env.SUPABASE_URL}/auth/v1` ||
    claims.role !== 'authenticated'
  ) {
    return null
  }

  return { id: claims.sub, email: claims.email }
}

// Returns a new session for a valid refresh token, or null
export async function renewSession(refreshToken) {
  if (!refreshToken) return null

  const { data, error } = await createAuthClient().auth.refreshSession({
    refresh_token: refreshToken,
  })

  if (error) {
    throwIfUnavailable(error)
    return null
  }

  return data.session
}
