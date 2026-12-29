import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { after, afterEach, before, mock, test } from 'node:test'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import {
  createTestEmail,
  createTestUser,
  ORIGIN,
  removeTestUser,
  startServer,
  toCookieHeader,
} from './helpers.js'

const { prisma } = await import('../src/lib/prisma.js')
const realFetch = globalThis.fetch
const googleKeys = await generateKeyPair('RS256')
const otherKeys = await generateKeyPair('RS256')
const emails = []

let api

before(async () => {
  api = await startServer()
})

afterEach(() => mock.restoreAll())

after(async () => {
  for (const email of emails) await removeTestUser(email)
  await api.stop()
})

function newGoogleUser() {
  const email = createTestEmail()
  emails.push(email)

  return { sub: randomUUID(), email, email_verified: true, name: 'Asha Rao' }
}

// Runs a whole Google login, with a stand-in for Google's side.
// `claims` changes the identity token and `options` breaks other parts.
async function logInWithGoogle(claims, options = {}) {
  const started = await api.request('GET', '/api/auth/google')
  const url = new URL(started.headers.get('location'))
  const cookie = toCookieHeader(started.cookies)
  let tokenRequest

  mock.method(globalThis, 'fetch', async (target, init) => {
    if (String(target).startsWith('https://www.googleapis.com/oauth2/v3/certs')) {
      const key = await exportJWK(googleKeys.publicKey)
      return Response.json({ keys: [{ ...key, kid: 'k1', alg: 'RS256' }] })
    }

    if (String(target).startsWith('https://oauth2.googleapis.com/token')) {
      tokenRequest = init.body
      const idToken = await new SignJWT({
        nonce: url.searchParams.get('nonce'),
        iss: 'https://accounts.google.com',
        aud: 'test-client-id',
        ...claims,
      })
        .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
        .setExpirationTime('1h')
        .sign((options.keys ?? googleKeys).privateKey)
      return Response.json({ id_token: idToken })
    }

    return realFetch(target, init)
  })

  const query = new URLSearchParams({
    code: 'a-code',
    state: options.state ?? url.searchParams.get('state'),
  })
  const res = await api.request('GET', `/api/auth/google/callback?${query}`, {
    cookie: 'cookie' in options ? options.cookie : cookie,
  })
  mock.restoreAll()

  return {
    url,
    tokenRequest,
    location: res.headers.get('location'),
    loginCookies: res.cookies.filter(
      (c) => /^tripmate_(access|refresh)=[^;]/.test(c)
    ),
  }
}

test('a new Google user gets an account and is logged in', async () => {
  const googleUser = newGoogleUser()
  const result = await logInWithGoogle(googleUser)

  assert.equal(result.location, ORIGIN)
  assert.equal(result.loginCookies.length, 2)

  // PKCE: the challenge sent first must match the verifier sent later
  const { searchParams } = result.url
  assert.equal(
    searchParams.get('code_challenge'),
    createHash('sha256')
      .update(result.tokenRequest.get('code_verifier'))
      .digest('base64url')
  )
  assert.equal(
    searchParams.get('redirect_uri'),
    `${ORIGIN}/api/auth/google/callback`
  )

  const me = await api.request('GET', '/api/auth/me', {
    cookie: toCookieHeader(result.loginCookies),
  })
  assert.equal(me.body.user.name, 'Asha Rao')

  // Logging in again uses the same account
  await logInWithGoogle({ ...googleUser, name: 'Changed' })
  assert.equal(
    await prisma.user.count({ where: { googleId: googleUser.sub } }),
    1
  )
})

test('an unverified account with the same email is made safe', async () => {
  const user = await createTestUser()
  emails.push(user.email)
  const googleUser = { ...newGoogleUser(), email: user.email }

  const result = await logInWithGoogle(googleUser)
  assert.equal(result.loginCookies.length, 2)

  const saved = await prisma.user.findUnique({
    where: { id: user.id },
    omit: { passwordHash: false },
    include: { sessions: true },
  })
  assert.equal(saved.googleId, googleUser.sub)
  assert.equal(saved.passwordHash, null)
  assert.equal(saved.sessions.length, 1)

  const login = await api.request('POST', '/api/auth/login', {
    body: { email: user.email, password: user.password },
  })
  assert.equal(login.status, 401)
})

test('a verified account keeps its password when Google is added', async () => {
  const user = await createTestUser()
  emails.push(user.email)
  await prisma.user.update({
    where: { id: user.id },
    data: { emailVerifiedAt: new Date() },
  })

  await logInWithGoogle({ ...newGoogleUser(), email: user.email })

  const login = await api.request('POST', '/api/auth/login', {
    body: { email: user.email, password: user.password },
  })
  assert.equal(login.status, 200)
})

test('Google answers that fail a check are refused', async () => {
  const googleUser = newGoogleUser()
  const cases = {
    'wrong state': [{}, { state: 'someone-elses' }],
    'no cookie': [{}, { cookie: undefined }],
    'wrong nonce': [{ nonce: 'old' }],
    'another app': [{ aud: 'another-app' }],
    'another issuer': [{ iss: 'https://evil.example' }],
    'unverified email': [{ email_verified: false }],
    'forged signature': [{}, { keys: otherKeys }],
  }

  for (const [name, [claims, options]] of Object.entries(cases)) {
    const result = await logInWithGoogle({ ...googleUser, ...claims }, options)

    assert.equal(result.location, `${ORIGIN}/login?error=google_failed`, name)
    assert.equal(result.loginCookies.length, 0, name)
  }

  assert.equal(await prisma.user.count({ where: { email: googleUser.email } }), 0)
})

test('cancelling at Google returns to the login page', async () => {
  const res = await api.request(
    'GET',
    '/api/auth/google/callback?error=access_denied'
  )

  assert.equal(
    res.headers.get('location'),
    `${ORIGIN}/login?error=google_cancelled`
  )
})
