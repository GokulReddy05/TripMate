import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import {
  createTestEmail,
  createTestUser,
  removeTestUser,
  startServer,
  toCookieHeader,
} from './helpers.js'

const { prisma } = await import('../src/lib/prisma.js')
const { renewAccess } = await import('../src/services/sessionService.js')

const newEmail = createTestEmail()
let api
let user

before(async () => {
  api = await startServer()
  user = await createTestUser()
})

after(async () => {
  await user?.remove()
  await removeTestUser(newEmail)
  await api.stop()
})

function logIn(password = user.password) {
  return api.request('POST', '/api/auth/login', {
    body: { email: user.email.toUpperCase(), password },
  })
}

function getRefreshCookie(cookies) {
  return toCookieHeader(cookies)
    .split('; ')
    .find((cookie) => cookie.startsWith('tripmate_refresh'))
}

test('signup creates the user, logs in and stores only a hash', async () => {
  const body = { name: ' Asha ', email: newEmail, password: 'long enough' }
  const res = await api.request('POST', '/api/auth/signup', { body })

  assert.equal(res.status, 201)
  assert.deepEqual(Object.keys(res.body.user), ['id', 'name', 'email'])
  assert.equal(res.body.user.name, 'Asha')
  assert.equal(res.cookies.length, 2)

  const saved = await prisma.user.findUnique({
    where: { email: newEmail },
    omit: { passwordHash: false },
  })
  assert.match(saved.passwordHash, /^\$2b\$12\$/)
  assert.ok(saved.createdAt && saved.updatedAt && saved.lastLoginAt)

  const again = await api.request('POST', '/api/auth/signup', { body })
  assert.equal(again.status, 409)
  assert.equal(again.body.error.code, 'email_taken')
})

test('queries leave the password hash out by default', async () => {
  const saved = await prisma.user.findUnique({ where: { id: user.id } })

  assert.equal('passwordHash' in saved, false)
})

test('login sets safe cookies that identify the user', async () => {
  const res = await logIn()

  assert.equal(res.status, 200)
  assert.deepEqual(res.body, {
    user: { id: user.id, name: 'Test Traveller', email: user.email },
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

test('logout ends that session and leaves other devices logged in', async () => {
  const phone = getRefreshCookie((await logIn()).cookies)
  const laptop = getRefreshCookie((await logIn()).cookies)
  const res = await api.request('POST', '/api/auth/logout', { cookie: phone })

  assert.equal(res.status, 204)
  assert.equal(res.cookies.filter((c) => c.includes('1970')).length, 2)

  const getMe = (cookie) => api.request('GET', '/api/auth/me', { cookie })
  assert.equal((await getMe(phone)).status, 401)
  assert.equal((await getMe(laptop)).status, 200)
})

test('logout works when nobody is logged in', async () => {
  assert.equal((await api.request('POST', '/api/auth/logout')).status, 204)
})

test('a session stops working after its end date', async () => {
  const cookie = getRefreshCookie((await logIn()).cookies)
  const token = cookie.split('=')[1]
  assert.ok(await renewAccess(token))

  await prisma.session.updateMany({
    where: { userId: user.id },
    data: { expiresAt: new Date(Date.now() - 1000) },
  })
  assert.equal(await renewAccess(token), null)
})
