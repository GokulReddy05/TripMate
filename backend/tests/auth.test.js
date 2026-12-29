import assert from 'node:assert/strict'
import { after, afterEach, before, mock, test } from 'node:test'
import { createTestUser, ORIGIN, startServer } from './helpers.js'

const { prisma } = await import('../src/lib/prisma.js')
const realFetch = globalThis.fetch
const signupDetails = {
  name: 'Test Traveller',
  email: 'new@example.com',
  password: 'long enough',
}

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

// Answers signups in place of Supabase, so tests never send real emails
function fakeSignup(status, body) {
  const calls = []

  mock.method(globalThis, 'fetch', (url, options) => {
    if (!String(url).includes('/auth/v1/signup')) {
      return realFetch(url, options)
    }

    calls.push({ url: String(url), body: JSON.parse(options.body) })
    return Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      })
    )
  })

  return calls
}

function toCookieHeader(cookies) {
  return cookies.map((cookie) => cookie.split(';')[0]).join('; ')
}

function logIn(password = user.password) {
  return api.request('POST', '/api/auth/login', {
    body: { email: user.email.toUpperCase(), password },
  })
}

test('login sets safe cookies and keeps tokens out of the response', async () => {
  const res = await logIn()

  assert.equal(res.status, 200)
  assert.deepEqual(res.body, {
    user: { id: user.id, email: user.email, name: 'Test Traveller' },
  })
  assert.equal(res.cookies.length, 2)
  for (const cookie of res.cookies) {
    assert.match(cookie, /HttpOnly/)
    assert.match(cookie, /SameSite=Lax/)
  }

  const me = await api.request('GET', '/api/auth/me', {
    cookie: toCookieHeader(res.cookies),
  })
  assert.deepEqual(me.body, res.body)
})

test('a wrong password and an unknown email look the same', async () => {
  const wrong = await logIn('wrong password')
  const unknown = await api.request('POST', '/api/auth/login', {
    body: { email: 'nobody@example.com', password: 'wrong password' },
  })

  assert.equal(wrong.status, 401)
  assert.deepEqual(wrong.body, unknown.body)
  assert.equal(wrong.cookies.length, 0)
})

test('logout clears the cookies and ends the login at Supabase', async () => {
  const { cookies } = await logIn()
  const cookie = toCookieHeader(cookies)
  const res = await api.request('POST', '/api/auth/logout', { cookie })

  assert.equal(res.status, 204)
  assert.equal(res.cookies.filter((c) => c.includes('1970')).length, 2)

  const refreshOnly = cookie.split('; ').find((c) => c.includes('refresh'))
  const me = await api.request('GET', '/api/auth/me', { cookie: refreshOnly })
  assert.equal(me.status, 401)
})

test('logout also works when the access token has expired', async () => {
  const { cookies } = await logIn()
  const cookie = toCookieHeader(cookies)
    .split('; ')
    .find((c) => c.includes('refresh'))

  assert.equal(
    (await api.request('POST', '/api/auth/logout', { cookie })).status,
    204
  )
  assert.equal(
    (await api.request('GET', '/api/auth/me', { cookie })).status,
    401
  )
})

test('logout works when nobody is logged in', async () => {
  assert.equal((await api.request('POST', '/api/auth/logout')).status, 204)
})

test('signup asks for confirmation when Supabase requires it', async () => {
  const calls = fakeSignup(200, { id: user.id, email: 'new@example.com' })
  const res = await api.request('POST', '/api/auth/signup', {
    body: signupDetails,
  })

  assert.equal(res.status, 202)
  assert.deepEqual(res.body, { user: null, confirmEmail: true })
  assert.equal(res.cookies.length, 0)
  assert.equal(calls[0].body.data.name, 'Test Traveller')
  assert.ok(
    calls[0].url.includes(encodeURIComponent(`${ORIGIN}/login`)),
    calls[0].url
  )
})

test('signup logs in and creates a profile without confirmation', async () => {
  await prisma.profile.deleteMany({ where: { id: user.id } })
  fakeSignup(200, user.session)
  const res = await api.request('POST', '/api/auth/signup', {
    body: signupDetails,
  })

  assert.equal(res.status, 201)
  assert.equal(res.body.user.name, 'Test Traveller')
  assert.equal(res.cookies.length, 2)

  const profile = await prisma.profile.findUnique({ where: { id: user.id } })
  assert.equal(profile.name, 'Test Traveller')
})

test('signup problems give clear errors', async () => {
  const cases = [
    [422, 'user_already_exists', 409, 'email_taken'],
    [429, 'over_email_send_rate_limit', 503, 'email_limit'],
    [422, 'weak_password', 400, 'invalid_data'],
    [400, 'email_address_invalid', 400, 'invalid_data'],
    [500, 'unexpected_failure', 503, 'login_unavailable'],
  ]

  for (const [status, code, expectedStatus, expectedCode] of cases) {
    fakeSignup(status, { code, error_code: code, msg: code })
    const res = await api.request('POST', '/api/auth/signup', {
      body: signupDetails,
    })
    mock.restoreAll()

    assert.equal(res.status, expectedStatus, code)
    assert.equal(res.body.error.code, expectedCode)
  }
})
