import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createTestUser, startServer, toCookieHeader } from './helpers.js'

const { prisma } = await import('../src/lib/prisma.js')
const { decrypt, encrypt } = await import('../src/lib/encryption.js')
const { createCode, getStep } = await import('../src/lib/totp.js')
const { logInWithGoogle } = await import('../src/services/authService.js')

const users = []
let api

before(async () => {
  api = await startServer()
})

after(async () => {
  await Promise.all(users.map((user) => user.remove()))
  await api.stop()
})

async function newUser() {
  const user = await createTestUser()
  users.push(user)
  const { accessToken, refreshToken } = user.session

  return {
    ...user,
    cookie: `tripmate_access=${accessToken}; tripmate_refresh=${refreshToken}`,
  }
}

const call = (user, method, path, body) =>
  api.request(method, `/api${path}`, { body, cookie: user.cookie })
const logIn = ({ email, password }) =>
  api.request('POST', '/api/auth/login', { body: { email, password } })
const sendCode = (cookies, code) =>
  api.request('POST', '/api/auth/login/code', {
    body: { code },
    cookie: toCookieHeader(cookies),
  })
const getSecurity = async (user) =>
  (await call(user, 'GET', '/security')).body.security

// Turns it on with the code of 30 seconds ago, so the current one is unused
async function turnOn(user) {
  const { body } = await call(user, 'POST', '/security/two-factor', {
    password: user.password,
  })
  const res = await call(user, 'POST', '/security/two-factor/confirm', {
    code: createCode(body.secret, getStep() - 1),
  })

  return { ...body, ...res.body, status: res.status }
}

test('codes match the examples of the standard', () => {
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'

  assert.equal(createCode(secret, getStep(59_000)), '287082')
  assert.equal(createCode(secret, getStep(1_111_111_109_000)), '081804')
  assert.equal(createCode(secret, getStep(20_000_000_000_000)), '353130')
})

test('encrypted text only opens unchanged and in its own place', () => {
  const value = encrypt('Z1234567', 'passport:a')

  assert.equal(decrypt(value, 'passport:a'), 'Z1234567')
  assert.notEqual(encrypt('Z1234567', 'passport:a'), value)
  assert.throws(() => decrypt(value, 'passport:b'))
  assert.throws(() => decrypt(`${value.slice(0, -2)}AA`, 'passport:a'))
})

test('a passport number is encrypted, and only its end is shown', async () => {
  const [asha, ravi] = await Promise.all([newUser(), newUser()])
  const changes = {
    nationality: 'IN',
    gender: 'Female',
    passportNumber: 'z123-4567',
    currency: 'CHF',
    timeZone: 'Asia/Kolkata',
    notifyTrips: false,
  }
  const { profile } = (await call(asha, 'PATCH', '/profile', changes)).body

  assert.equal(profile.passportEnding, '567')
  assert.equal('passportNumber' in profile, false)
  assert.equal(profile.nationality, 'IN')
  assert.equal(profile.notifyTrips, false)
  assert.equal(profile.notifyToDos, true)
  assert.ok(new Date(profile.joinedAt) <= new Date())

  const saved = await prisma.user.findUnique({
    where: { id: asha.id },
    omit: { passportNumber: false },
  })
  assert.match(saved.passportNumber, /^v1\./)
  assert.doesNotMatch(saved.passportNumber, /Z1234567/)

  const read = async (user) =>
    (await call(user, 'GET', '/profile/passport-number')).body.passportNumber
  assert.equal(await read(asha), 'Z1234567')
  assert.equal(await read(ravi), '')

  // Other changes keep it, and an empty one removes it
  await call(asha, 'PATCH', '/profile', { gender: '' })
  assert.equal(await read(asha), 'Z1234567')
  await call(asha, 'PATCH', '/profile', { passportNumber: '' })
  assert.equal(await read(asha), '')
})

test('the database refuses a passport number that is not encrypted', async () => {
  const user = await newUser()

  await assert.rejects(
    prisma.user.update({
      where: { id: user.id },
      data: { passportNumber: 'Z1234567' },
    }),
    /users_passport_number_check/
  )
})

test('wrong profile details are refused', async () => {
  const user = await newUser()
  const results = await Promise.all(
    [
      { nationality: 'India' },
      { gender: 'x' },
      { passportNumber: '12' },
      { currency: 'XYZ' },
      { timeZone: 'Mars/Base' },
      { notifyTrips: 'yes' },
      { joinedAt: '2020-01-01' },
    ].map((body) => call(user, 'PATCH', '/profile', body))
  )

  assert.deepEqual([...new Set(results.map(({ status }) => status))], [400])
})

test('a new password logs out other devices only', async () => {
  const user = await newUser()
  const other = await logIn(user)
  assert.equal((await getSecurity(user)).otherSessions, 1)

  const change = (currentPassword, newPassword) =>
    call(user, 'PUT', '/security/password', { currentPassword, newPassword })
  const wrong = await change('not my password', 'a new password')
  assert.equal(wrong.status, 403)
  assert.equal(wrong.body.error.details[0].field, 'currentPassword')
  assert.equal((await change(user.password, 'short')).status, 400)
  assert.equal((await change(user.password, 'a new password')).status, 204)

  assert.equal((await logIn(user)).status, 401)
  assert.equal(
    (await logIn({ ...user, password: 'a new password' })).status,
    200
  )

  // Without its short access token, the other device can't renew its login
  const refreshOnly = (cookies) =>
    api.request('GET', '/api/auth/me', {
      cookie: toCookieHeader(cookies.filter((c) => c.includes('_refresh='))),
    })
  assert.equal((await refreshOnly(other.cookies)).status, 401)
  assert.equal(
    (await refreshOnly([`tripmate_refresh=${user.session.refreshToken}`]))
      .status,
    200
  )
})

test('other devices can be logged out', async () => {
  const user = await newUser()
  await logIn(user)

  assert.equal(
    (await call(user, 'DELETE', '/security/other-sessions')).status,
    204
  )
  assert.equal((await getSecurity(user)).otherSessions, 0)
  assert.equal(await prisma.session.count({ where: { userId: user.id } }), 1)
})

test('with two-factor on, a password alone is not a login', async () => {
  const user = await newUser()
  const wrong = await call(user, 'POST', '/security/two-factor', {
    password: 'not my password',
  })
  assert.equal(wrong.status, 403)

  const { secret, url, recoveryCodes, status } = await turnOn(user)
  assert.equal(status, 200)
  assert.match(url, /^otpauth:\/\/totp\/TripMate/)
  assert.equal(recoveryCodes.length, 8)

  // Neither the secret nor the codes are readable in the database
  const row = await prisma.twoFactor.findUnique({
    where: { userId: user.id },
    include: { recoveryCodes: true },
  })
  assert.equal(JSON.stringify(row).includes(secret), false)
  assert.equal(
    JSON.stringify(row).includes(recoveryCodes[0].replace('-', '')),
    false
  )

  const first = await logIn(user)
  assert.deepEqual(first.body, { needsCode: true })
  assert.equal(first.cookies.length, 1)
  assert.match(first.cookies[0], /^tripmate_code=.*HttpOnly/)

  // That cookie is no login, not even under the name of one
  const token = first.cookies[0].match(/=([^;]+)/)[1]
  const fake = await api.request('GET', '/api/auth/me', {
    cookie: `tripmate_access=${token}; tripmate_code=${token}`,
  })
  assert.equal(fake.status, 401)

  assert.equal((await sendCode(first.cookies, '000000')).status, 401)
  assert.equal((await sendCode([], '000000')).status, 401)
  // The one that turned it on can't be used again
  const used = createCode(secret, getStep() - 1)
  assert.equal((await sendCode(first.cookies, used)).status, 401)

  const code = createCode(secret, getStep())
  const both = await Promise.all([
    sendCode(first.cookies, code),
    sendCode(first.cookies, code),
  ])
  assert.deepEqual(both.map((res) => res.status).sort(), [200, 401])
  const done = both.find((res) => res.status === 200)
  assert.equal(done.body.user.id, user.id)
  const me = await api.request('GET', '/api/auth/me', {
    cookie: toCookieHeader(done.cookies.filter((c) => !c.includes('_code='))),
  })
  assert.equal(me.status, 200)
})

test('a recovery code works once, and can turn two-factor off', async () => {
  const user = await newUser()
  const { recoveryCodes } = await turnOn(user)
  const { cookies } = await logIn(user)

  assert.equal(
    (await sendCode(cookies, recoveryCodes[0].toLowerCase())).status,
    200
  )
  assert.equal((await sendCode(cookies, recoveryCodes[0])).status, 401)
  assert.equal((await getSecurity(user)).recoveryCodesLeft, 7)

  const turnOff = (code) => call(user, 'DELETE', '/security/two-factor', { code })
  assert.equal((await turnOff('000000')).status, 403)
  assert.equal((await turnOff(recoveryCodes[1])).status, 204)
  assert.equal((await getSecurity(user)).isTwoFactorOn, false)
  assert.equal(
    await prisma.recoveryCode.count({ where: { userId: user.id } }),
    0
  )
  assert.equal((await logIn(user)).body.user.id, user.id)
})

test('two-factor that was never confirmed changes nothing', async () => {
  const user = await newUser()
  const { status } = await call(user, 'POST', '/security/two-factor', {
    password: user.password,
  })

  assert.equal(status, 201)
  assert.equal((await getSecurity(user)).isTwoFactorOn, false)
  assert.equal((await logIn(user)).body.user.id, user.id)
})

test('guessing codes is stopped, also with the right one', async () => {
  const user = await newUser()
  const { secret } = await turnOn(user)
  const { cookies } = await logIn(user)

  for (let count = 0; count < 5; count += 1) {
    assert.equal((await sendCode(cookies, '000000')).status, 401)
  }

  const right = createCode(secret, getStep())
  assert.equal((await sendCode(cookies, right)).status, 429)
})

test('Google logins need the code too', async () => {
  const user = await newUser()
  const google = { googleId: user.id, email: user.email, name: 'Asha' }
  await prisma.user.update({
    where: { id: user.id },
    data: { emailVerifiedAt: new Date() },
  })
  await turnOn(user)

  assert.deepEqual(Object.keys(await logInWithGoogle(google)), ['codeToken'])
})

test('a stranger can not lock the owner of an email out', async () => {
  // Someone signed up with an email that isn't theirs, and turned it on
  const user = await newUser()
  await turnOn(user)
  const result = await logInWithGoogle({
    googleId: user.id,
    email: user.email,
    name: 'Asha',
  })

  assert.equal(result.user.id, user.id)
  assert.equal(await prisma.twoFactor.count({ where: { userId: user.id } }), 0)
})
