import { createAuthClient } from '../lib/supabase.js'
import { HttpError } from '../middleware/errors.js'
import { getOrCreateProfile } from './profileService.js'
import { renewSession, throwIfUnavailable } from './tokenService.js'

// What the app may know about the logged-in user
export async function getAccount({ id, email, name }) {
  const profile = await getOrCreateProfile({ id, email, name })

  return { id, email, name: profile.name }
}

function getAccountFromSession({ user }) {
  return getAccount({
    id: user.id,
    email: user.email,
    name: user.user_metadata?.name,
  })
}

function invalidField(field, message) {
  return new HttpError(400, 'invalid_data', message, [{ field, message }])
}

// The session is null when the user must confirm their email first
export async function signUp({ name, email, password, confirmUrl }) {
  const { data, error } = await createAuthClient().auth.signUp({
    email,
    password,
    options: { data: { name }, emailRedirectTo: confirmUrl },
  })

  if (error) {
    if (['user_already_exists', 'email_exists'].includes(error.code)) {
      throw new HttpError(
        409,
        'email_taken',
        'An account with this email already exists. Log in instead.'
      )
    }

    if (error.code === 'over_email_send_rate_limit') {
      throw new HttpError(
        503,
        'email_limit',
        "We can't send more confirmation emails right now. Please try again in an hour."
      )
    }

    if (error.code === 'weak_password') {
      throw invalidField('password', 'Choose a stronger password.')
    }

    if (
      ['email_address_invalid', 'email_address_not_authorized'].includes(
        error.code
      )
    ) {
      throw invalidField('email', "This email address can't be used.")
    }

    throwIfUnavailable(error)
    throw error
  }

  if (!data.session) return { session: null, user: null }

  return {
    session: data.session,
    user: await getAccountFromSession(data.session),
  }
}

export async function logIn({ email, password }) {
  const { data, error } = await createAuthClient().auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    if (error.code === 'invalid_credentials') {
      throw new HttpError(401, 'wrong_login', 'Wrong email or password.')
    }

    if (error.code === 'email_not_confirmed') {
      throw new HttpError(
        403,
        'email_not_confirmed',
        'Confirm your email first, using the link we sent you.'
      )
    }

    throwIfUnavailable(error)
    throw error
  }

  return {
    session: data.session,
    user: await getAccountFromSession(data.session),
  }
}

// Ends this login at Supabase, so its refresh token stops working. Never
// throws, because the user must be able to log out during an outage.
export async function logOut({ accessToken, refreshToken }) {
  try {
    const { admin } = createAuthClient().auth
    const { error } = accessToken
      ? await admin.signOut(accessToken, 'local')
      : { error: true }

    if (!error) return

    // The access token had expired, so get a new one to log out with
    const session = await renewSession(refreshToken)
    if (session) await admin.signOut(session.access_token, 'local')
  } catch (error) {
    console.error('Supabase logout failed:', error.name)
  }
}
