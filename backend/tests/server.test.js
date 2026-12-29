import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { startServer } from './helpers.js'

let api

before(async () => {
  api = await startServer()
})

after(() => api.stop())

test('health check reports the database as connected', async () => {
  const res = await api.request('GET', '/api/health')

  assert.equal(res.status, 200)
  assert.deepEqual(res.body, { status: 'ok', database: 'connected' })
  assert.equal(res.headers.get('x-powered-by'), null)
})

test('unknown URLs return a JSON 404', async () => {
  const res = await api.request('GET', '/api/nope')

  assert.equal(res.status, 404)
  assert.equal(res.body.error.code, 'not_found')
})

test('invalid JSON returns 400', async () => {
  const res = await api.request('POST', '/api/auth/login', { body: '{bad' })

  assert.equal(res.status, 400)
  assert.equal(res.body.error.code, 'invalid_json')
})

test('changes from other websites are refused', async () => {
  for (const origin of ['https://evil.example', 'null', null]) {
    const res = await api.request('POST', '/api/auth/logout', { origin })

    assert.equal(res.status, 403)
    assert.equal(res.body.error.code, 'wrong_origin')
  }
})
