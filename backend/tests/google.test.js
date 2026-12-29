import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { after, afterEach, before, mock, test } from 'node:test'
import {
  createTestUser,
  ORIGIN,
  startServer,
  toCookieHeader,
} from './helpers.js'

const realFetch = globalThis.fetch
const CALLBACK = '/api/auth/google/callback'
let api
let user

before(async () => {
  api = await startServer()
  user = await createTestUser()
})

afterEach(() => mock.restoreAll())

after(async () => {
  await user?.remove()
  await api.stop()
})

// Stands in for Supabase's Google login, which needs a real person
function fakeSupabase({ google = true, isCodeValid = true } = {}) {
  const exchanges = []

  mock.method(globalThis, 'fetch', async (url, options) => {
    if (String(url).endsWith('/auth/v1/settings')) {
      return Response.json({ external: { google } })
    }

    if (String(url).includes('/auth/v1/token?grant_type=pkce')) {
      exchanges.push(JSON.parse(options.body))
      return isCodeValid
        ? Response.json(user.session)
        : Response.json({ error_code: 'bad_code_verifier' }, { status: 400 })
    }

    return realFetch(url, options)
  })

  return exchanges
}

function hasLoginCookies(res) {
  return res.cookies.some((c) => /^tripmate_(access|refresh)=[^;]/.test(c))
}

test('Google login uses PKCE and logs the user in', async () => {
  const exchanges = fakeSupabase()
  const started = await api.request('GET', '/api/auth/google')
  const url = new URL(started.headers.get('location'))

  assert.ok(url.pathname.endsWith('/auth/v1/authorize'))
  assert.equal(url.searchParams.get('provider'), 'google')
  assert.equal(url.searchParams.get('redirect_to'), ORIGIN + CALLBACK)
  assert.match(started.cookies[0], /^tripmate_google=.*HttpOnly/)

  const res = await api.request('GET', `${CALLBACK}?code=a-code`, {
    cookie: toCookieHeader(started.cookies),
  })
  assert.equal(res.headers.get('location'), ORIGIN)
  assert.ok(hasLoginCookies(res))

  // The challenge sent first must match the secret sent later
  assert.equal(exchanges[0].auth_code, 'a-code')
  assert.equal(
    url.searchParams.get('code_challenge'),
    createHash('sha256')
      .update(exchanges[0].code_verifier)
      .digest('base64url')
  )

  const me = await api.request('GET', '/api/auth/me', {
    cookie: toCookieHeader(
      res.cookies.filter((c) => !c.startsWith('tripmate_google'))
    ),
  })
  assert.equal(me.body.user.email, user.email)
})

test('a login started in another browser is refused', async () => {
  const exchanges = fakeSupabase()

  for (const cookie of [undefined, 'tripmate_google=broken']) {
    const res = await api.request('GET', `${CALLBACK}?code=stolen`, { cookie })

    assert.equal(
      res.headers.get('location'),
      `${ORIGIN}/login?error=google_failed`
    )
    assert.equal(hasLoginCookies(res), false)
  }
  assert.equal(exchanges.length, 0)
})

test('a code that Supabase refuses does not log in', async () => {
  fakeSupabase({ isCodeValid: false })
  const { cookies } = await api.request('GET', '/api/auth/google')
  const res = await api.request('GET', `${CALLBACK}?code=bad`, {
    cookie: toCookieHeader(cookies),
  })

  assert.equal(
    res.headers.get('location'),
    `${ORIGIN}/login?error=google_failed`
  )
  assert.equal(hasLoginCookies(res), false)
})

test('cancelling and a missing setup are explained', async () => {
  const cancelled = await api.request('GET', `${CALLBACK}?error=access_denied`)
  assert.equal(
    cancelled.headers.get('location'),
    `${ORIGIN}/login?error=google_cancelled`
  )

  fakeSupabase({ google: false })
  const notReady = await api.request('GET', '/api/auth/google')
  assert.equal(
    notReady.headers.get('location'),
    `${ORIGIN}/login?error=google_not_ready`
  )
})
