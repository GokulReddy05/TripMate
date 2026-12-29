import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import express from 'express'
import { startServer } from './helpers.js'

const { handleErrors, HttpError } = await import('../src/middleware/errors.js')
const { loginLimiter } = await import('../src/middleware/rateLimits.js')

let api
let loginApi

before(async () => {
  api = await startServer()

  // A stand-in login that only accepts the password "right"
  const loginApp = express()
  loginApp.use(express.json())
  loginApp.post('/login', loginLimiter, (req, res) => {
    if (req.body.password !== 'right') {
      throw new HttpError(401, 'wrong_login', 'Wrong email or password.')
    }
    res.json({})
  })
  loginApp.use(handleErrors)
  loginApi = await startServer(loginApp)
})

after(() => Promise.all([api.stop(), loginApi.stop()]))

test('the sixth failed login is blocked for that email only', async () => {
  const login = async (email, password) =>
    (await loginApi.request('POST', '/login', { body: { email, password } }))
      .status

  // Correct logins don't use up attempts
  for (let i = 0; i < 6; i++) {
    assert.equal(await login('a@example.com', 'right'), 200)
  }
  for (let i = 0; i < 5; i++) {
    assert.equal(await login('a@example.com', 'wrong'), 401)
  }

  assert.equal(await login('a@example.com', 'right'), 429)
  assert.equal(await login('b@example.com', 'right'), 200)
})

test('the 301st API request is blocked with a time to retry', async () => {
  for (let i = 0; i < 300; i++) {
    assert.equal((await api.request('GET', '/api/nope')).status, 404)
  }

  const res = await api.request('GET', '/api/nope')
  assert.equal(res.status, 429)
  assert.equal(res.body.error.code, 'too_many_requests')
  assert.ok(Number(res.headers.get('retry-after')) > 0)
})
