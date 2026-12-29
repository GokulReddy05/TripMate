import { createHash } from 'node:crypto'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { env } from '../config/env.js'
import { createRandomToken } from '../lib/tokens.js'

const LOGIN_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const KEYS_URL = 'https://www.googleapis.com/oauth2/v3/certs'
const CALLBACK_PATH = '/api/auth/google/callback'

const googleKeys = createRemoteJWKSet(new URL(KEYS_URL))

export const isGoogleReady = Boolean(
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
)

// OAuth 2.0 authorization code flow with PKCE. The secrets stay in a cookie:
// - state proves the answer belongs to a login this browser started
// - verifier (PKCE) makes a stolen code useless
// - nonce makes an old identity token useless
export function startGoogleLogin(origin) {
  const secrets = {
    state: createRandomToken(),
    verifier: createRandomToken(),
    nonce: createRandomToken(),
  }
  const url = new URL(LOGIN_URL)

  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: origin + CALLBACK_PATH,
    response_type: 'code',
    scope: 'openid email profile',
    state: secrets.state,
    nonce: secrets.nonce,
    code_challenge: createHash('sha256')
      .update(secrets.verifier)
      .digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  })

  return { url: url.href, secrets }
}

// Swaps the code for the user's details. Throws if anything doesn't check out.
export async function getGoogleUser({ code, secrets, origin }) {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      code,
      code_verifier: secrets.verifier,
      grant_type: 'authorization_code',
      redirect_uri: origin + CALLBACK_PATH,
    }),
    signal: AbortSignal.timeout(10_000),
  })

  if (!response.ok) {
    throw new Error(`Google refused the code (status ${response.status})`)
  }

  const { id_token: idToken } = await response.json()
  const { payload } = await jwtVerify(idToken, googleKeys, {
    algorithms: ['RS256'],
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    audience: env.GOOGLE_CLIENT_ID,
    requiredClaims: ['sub', 'exp'],
  })

  if (payload.nonce !== secrets.nonce) {
    throw new Error('Google sent an identity token for another login')
  }

  if (!payload.email || payload.email_verified !== true) {
    throw new Error('Google has not verified this email')
  }

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name,
    avatarUrl: payload.picture?.startsWith('https://') ? payload.picture : null,
  }
}
