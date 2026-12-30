import assert from 'node:assert/strict'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import { createTestUser, startServer } from './helpers.js'

const { prisma } = await import('../src/lib/prisma.js')

const PDF = '%PDF-1.7 a boarding pass'
const realFetch = globalThis.fetch
// A stand-in for the storage bucket: path -> content type
const files = new Map()
let isStorageDown = false
let api
let asha
let ravi
let tripId

function useFakeStorage() {
  globalThis.fetch = async (url, options = {}) => {
    const [, path] = String(url).split('/storage/v1/object/')
    if (!path) return realFetch(url, options)
    if (isStorageDown) return Response.json({ message: 'down' }, { status: 500 })

    if (options.method === 'DELETE') {
      assert.equal(path, 'documents-test')
      for (const name of JSON.parse(options.body).prefixes) files.delete(name)
      return Response.json([])
    }

    if (path.startsWith('sign/')) {
      const { expiresIn } = JSON.parse(options.body)
      return Response.json({ signedURL: `/object/${path}?for=${expiresIn}` })
    }

    files.set(
      path.replace('documents-test/', ''),
      new Headers(options.headers).get('content-type')
    )
    return Response.json({ Id: '1', Key: path })
  }
}

function call(user, method, path, body) {
  const cookie = `tripmate_access=${user.session.accessToken}`

  return api.request(method, `/api${path}`, { body, cookie })
}

const docsPath = (rest = '', trip = tripId) => `/trips/${trip}/documents${rest}`

function upload(user, { trip, ...fields }, content = PDF) {
  const form = new FormData()
  for (const [name, value] of Object.entries(fields)) form.append(name, value)
  if (content) form.append('file', new Blob([content]), 'my passport.pdf')

  return call(user, 'POST', docsPath('', trip), form)
}

const list = async (trip) =>
  (await call(asha, 'GET', docsPath('', trip))).body.documents
const filesOf = (user) =>
  [...files.keys()].filter((path) => path.startsWith(user.id))
const newTrip = async (user) =>
  (
    await call(user, 'POST', '/trips', {
      journeyName: 'Alps',
      travelType: 'Couple',
      destination: { name: 'Grindelwald', country: 'Switzerland' },
      startDate: '2027-01-08',
      endDate: '2027-01-11',
    })
  ).body.trip.id

before(async () => {
  api = await startServer()
  ;[asha, ravi] = await Promise.all([createTestUser(), createTestUser()])
  tripId = await newTrip(asha)
})

beforeEach(useFakeStorage)

afterEach(() => {
  isStorageDown = false
  globalThis.fetch = realFetch
})

after(async () => {
  await Promise.all([asha?.remove(), ravi?.remove()])
  await api.stop()
})

test('a document can be uploaded, opened and deleted', async () => {
  const res = await upload(asha, {
    type: 'passport',
    name: ' My passport ',
    expiresOn: '2030-05-01',
  })
  const { document } = res.body

  assert.equal(res.status, 201)
  assert.deepEqual(document, {
    id: document.id,
    tripId,
    type: 'passport',
    name: 'My passport',
    mimeType: 'application/pdf',
    sizeBytes: PDF.length,
    expiresOn: '2030-05-01',
  })
  assert.deepEqual(await list(), [document])

  // The path says nothing about what is in the file
  const [path] = filesOf(asha)
  assert.doesNotMatch(path, /passport/)
  assert.equal(files.get(path), 'application/pdf')

  const opened = await call(asha, 'GET', docsPath(`/${document.id}/file`))
  assert.equal(opened.status, 302)
  assert.match(opened.headers.get('location'), /documents-test\/.+for=60/)
  assert.equal(opened.headers.get('cache-control'), 'no-store')

  const gone = await call(asha, 'DELETE', docsPath(`/${document.id}`))
  assert.equal(gone.status, 204)
  assert.deepEqual(await list(), [])
  assert.deepEqual(filesOf(asha), [])
})

test('wrong files and details are refused before anything is stored', async () => {
  const visa = { type: 'visa', name: 'Visa' }
  const results = await Promise.all([
    upload(asha, visa, '<html><script>alert(1)</script>'),
    upload(asha, visa, ''),
    upload(asha, { type: 'secret', name: 'Visa' }),
    upload(asha, { type: 'visa', name: ' ' }),
    upload(asha, { ...visa, expiresOn: '2027-02-31' }),
    upload(asha, { ...visa, trip: 'not-a-trip' }),
    call(asha, 'POST', docsPath(), visa),
    upload(asha, visa, PDF + 'a'.repeat(10 * 1024 * 1024)),
    upload(asha, visa, PDF + 'a'.repeat(12 * 1024 * 1024)),
  ])

  assert.deepEqual(
    results.map(({ status }) => status),
    [400, 400, 400, 400, 400, 400, 400, 413, 413]
  )
  assert.equal(files.size, 0)
})

test("nobody can reach another user's documents or trips", async () => {
  const { document } = (
    await upload(asha, { type: 'ticket', name: 'Train' })
  ).body
  const results = await Promise.all([
    call(ravi, 'GET', docsPath()),
    upload(ravi, { type: 'ticket', name: 'Train' }),
    call(ravi, 'GET', docsPath(`/${document.id}/file`)),
    call(ravi, 'DELETE', docsPath(`/${document.id}`)),
    call(ravi, 'DELETE', `/trips/${tripId}`),
  ])

  assert.deepEqual(
    results.map(({ status }) => status),
    [404, 404, 404, 404, 404]
  )
  assert.deepEqual(await list(), [document])
  assert.equal(filesOf(asha).length, 1)
})

test('the database refuses a document for a trip of someone else', async () => {
  const trip = await newTrip(asha)
  const add = (user) =>
    prisma.document.create({
      data: {
        userId: user.id,
        tripId: trip,
        filePath: `${user.id}/owner-check`,
        sizeBytes: 1,
        type: 'other',
        name: 'Test',
        mimeType: 'application/pdf',
      },
    })

  // P2003: a foreign key doesn't match
  await assert.rejects(add(ravi), { code: 'P2003' })

  const { id } = await add(asha)
  await assert.rejects(
    prisma.document.update({ where: { id }, data: { userId: ravi.id } }),
    { code: 'P2003' }
  )
  await prisma.document.delete({ where: { id } })
})

test('nothing is lost or left behind when the storage is down', async () => {
  const before = await list()
  isStorageDown = true
  const results = await Promise.all([
    upload(asha, { type: 'visa', name: 'Visa' }),
    call(asha, 'DELETE', docsPath(`/${before[0].id}`)),
    call(asha, 'DELETE', `/trips/${tripId}`),
    call(asha, 'DELETE', '/profile/data'),
  ])

  assert.deepEqual(
    results.map(({ status }) => status),
    [502, 502, 502, 502]
  )
  assert.deepEqual(await list(), before)
})

test('a passport belongs to its trip only, and goes with it', async () => {
  const otherTrip = await newTrip(asha)
  const passport = { type: 'passport', name: 'Passport' }
  const { document } = (await upload(asha, { ...passport, trip: otherTrip }))
    .body

  assert.deepEqual(await list(otherTrip), [document])
  assert.ok((await list()).every(({ id }) => id !== document.id))

  // Not even its owner can reach it through another trip
  const wrongTrip = docsPath(`/${document.id}`)
  assert.equal((await call(asha, 'GET', `${wrongTrip}/file`)).status, 404)
  assert.equal((await call(asha, 'DELETE', wrongTrip)).status, 404)

  assert.equal((await call(asha, 'DELETE', `/trips/${tripId}`)).status, 204)
  assert.deepEqual(await list(otherTrip), [document])
  assert.equal(filesOf(asha).length, 1)
})

test('documents that run out are listed for trips that are not over', async () => {
  const trip = await newTrip(asha)
  await upload(asha, {
    trip,
    type: 'visa',
    name: 'Runs out',
    expiresOn: '2027-02-01',
  })
  const get = async (user) =>
    (await call(user, 'GET', '/documents/expiring')).body.documents
  const names = async (user) => (await get(user)).map(({ name }) => name)

  assert.ok((await names(asha)).includes('Runs out'))
  assert.deepEqual(await names(ravi), [])

  await prisma.trip.update({
    where: { id: trip },
    data: { startDate: new Date('2020-01-01'), endDate: new Date('2020-01-02') },
  })
  assert.equal((await names(asha)).includes('Runs out'), false)

  // The next test counts what is left
  assert.equal((await call(asha, 'DELETE', `/trips/${trip}`)).status, 204)
})

test('deleting all data deletes every file', async () => {
  assert.equal(filesOf(asha).length, 1)
  assert.equal((await call(asha, 'DELETE', '/profile/data')).status, 204)
  assert.deepEqual(filesOf(asha), [])
  assert.equal(await prisma.document.count({ where: { userId: asha.id } }), 0)
})

test('a user can keep 40 documents', async () => {
  const trip = await newTrip(ravi)
  await prisma.document.createMany({
    data: Array.from({ length: 40 }, (_, index) => ({
      userId: ravi.id,
      tripId: trip,
      type: 'visa',
      name: 'Visa',
      filePath: `${ravi.id}/${index}.pdf`,
      mimeType: 'application/pdf',
      sizeBytes: 1,
    })),
  })

  assert.equal((await upload(ravi, { type: 'visa', name: 'x', trip })).status, 409)
  assert.deepEqual(filesOf(ravi), [])
})
