import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import express from 'express'
import { handleErrors, notFound } from '../src/middleware/errors.js'
import { servePages } from '../src/middleware/pages.js'
import { securityHeaders } from '../src/middleware/securityHeaders.js'

let folder, server, url

before(async () => {
  folder = await mkdtemp(join(tmpdir(), 'tripmate-pages-'))
  await mkdir(join(folder, 'assets'))
  await writeFile(join(folder, 'index.html'), '<title>TripMate</title>')
  await writeFile(join(folder, 'assets', 'app-123.js'), 'start()')

  const app = express()
  app.use(securityHeaders, servePages(folder), notFound, handleErrors)
  server = await new Promise((resolve) => {
    const started = app.listen(0, () => resolve(started))
  })
  url = `http://localhost:${server.address().port}`
})

after(async () => {
  server.closeAllConnections()
  server.close()
  await rm(folder, { recursive: true })
})

test('every page address gets the app, and is checked for changes', async () => {
  for (const path of ['/', '/itinerary', '/trips/123']) {
    const response = await fetch(url + path)

    assert.equal(response.status, 200)
    assert.match(await response.text(), /TripMate/)
    assert.match(response.headers.get('cache-control'), /max-age=0/)
  }
})

test('built files are kept by the browser, and missing ones are not found', async () => {
  const found = await fetch(`${url}/assets/app-123.js`)
  assert.equal(found.status, 200)
  assert.match(found.headers.get('cache-control'), /immutable/)

  const missing = await fetch(`${url}/assets/old-456.js`)
  assert.equal(missing.status, 404)
})

test('unknown API addresses never get a page', async () => {
  const response = await fetch(`${url}/api/nothing`)

  assert.equal(response.status, 404)
  assert.equal((await response.json()).error.code, 'not_found')
})

test('the pages may only call the sites they need', async () => {
  const policy = (await fetch(url)).headers.get('content-security-policy')

  assert.match(policy, /script-src 'self'/)
  assert.match(policy, /connect-src 'self' https:\/\/photon\.komoot\.io/)
})
