import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

process.env.NODE_ENV = 'test'

const { app } = await import('../src/server.js')
const { prisma } = await import('../src/lib/prisma.js')

let server
let baseUrl

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve)
  })
  baseUrl = `http://localhost:${server.address().port}`
})

after(async () => {
  server.close()
  await prisma.$disconnect()
})

test('health check reports the database as connected', async () => {
  const res = await fetch(`${baseUrl}/api/health`)

  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), { status: 'ok', database: 'connected' })
})

test('unknown URLs return a JSON 404', async () => {
  const res = await fetch(`${baseUrl}/api/nope`)

  assert.equal(res.status, 404)
  assert.equal((await res.json()).error.code, 'not_found')
})

test('invalid JSON returns 400', async () => {
  const res = await fetch(`${baseUrl}/api/health`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad',
  })

  assert.equal(res.status, 400)
  assert.equal((await res.json()).error.code, 'invalid_json')
})

test('responses do not reveal that the server uses Express', async () => {
  const res = await fetch(`${baseUrl}/api/health`)

  assert.equal(res.headers.get('x-powered-by'), null)
})
