import assert from 'node:assert/strict'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import { createTestUser, startServer } from './helpers.js'

const { prisma } = await import('../src/lib/prisma.js')

const JPG = Buffer.from('\xFF\xD8\xFF a mountain', 'latin1')
const realFetch = globalThis.fetch
// A stand-in for the storage bucket: path -> content type
const files = new Map()
let linkRequests = 0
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
      assert.equal(path, 'memories-test')
      for (const name of JSON.parse(options.body).prefixes) files.delete(name)
      return Response.json([])
    }

    if (path === 'sign/memories-test') {
      const { expiresIn, paths } = JSON.parse(options.body)
      linkRequests += 1
      return Response.json(
        paths.map((name) =>
          files.has(name)
            ? { path: name, signedURL: `/object/${name}?for=${expiresIn}` }
            : { path: name, signedURL: null, error: 'Not found' }
        )
      )
    }

    files.set(
      path.replace('memories-test/', ''),
      new Headers(options.headers).get('content-type')
    )
    return Response.json({ Id: '1', Key: path })
  }
}

function call(user, method, path, body) {
  const cookie = `tripmate_access=${user.session.accessToken}`

  return api.request(method, `/api${path}`, { body, cookie })
}

function upload(user, fields = {}, content = JPG) {
  const form = new FormData()
  const all = {
    tripId,
    takenOn: '2027-01-09',
    width: 1600,
    height: 1200,
    ...fields,
  }
  for (const [name, value] of Object.entries(all)) form.append(name, value)
  if (content) form.append('file', new Blob([content]), 'IMG_1.jpg')

  return call(user, 'POST', '/memories', form)
}

const list = async (user = asha) =>
  (await call(user, 'GET', '/memories')).body.memories
const filesOf = (user) =>
  [...files.keys()].filter((path) => path.startsWith(user.id))
const statuses = (results) => results.map(({ status }) => status)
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

test('a photo can be added, changed and deleted', async () => {
  const res = await upload(asha, {
    caption: ' First snow ',
    latitude: 46.62,
    longitude: 8.04,
  })
  const { memory } = res.body

  assert.equal(res.status, 201)
  const { url, ...rest } = memory
  assert.deepEqual(rest, {
    id: memory.id,
    tripId,
    width: 1600,
    height: 1200,
    caption: 'First snow',
    takenOn: '2027-01-09',
    latitude: 46.62,
    longitude: 8.04,
    isFavorite: false,
  })
  assert.match(url, /for=3600/)
  assert.deepEqual(await list(), [memory])
  assert.deepEqual([...files.values()], ['image/jpeg'])

  const changes = {
    caption: '',
    takenOn: '2027-01-10',
    latitude: null,
    longitude: null,
    isFavorite: true,
  }
  const path = `/memories/${memory.id}`
  assert.equal((await call(asha, 'PUT', path, changes)).status, 204)
  assert.deepEqual(await list(), [{ ...memory, ...changes }])

  assert.equal((await call(asha, 'DELETE', path)).status, 204)
  assert.deepEqual(await list(), [])
  assert.deepEqual(filesOf(asha), [])
})

test('photos come by date, with all links in one request', async () => {
  await upload(asha, { takenOn: '2027-01-11' })
  await upload(asha, { takenOn: '2027-01-08' })
  const before = linkRequests
  const memories = await list()

  assert.deepEqual(
    memories.map(({ takenOn }) => takenOn),
    ['2027-01-08', '2027-01-11']
  )
  assert.equal(linkRequests - before, 1)

  // A missing file doesn't hide the others
  const [first, ...others] = [...files]
  files.delete(first[0])
  assert.equal((await list()).filter(({ url }) => url === null).length, 1)
  files.clear()
  for (const [name, type] of [first, ...others]) files.set(name, type)
})

test('wrong photos and details are refused before anything is stored', async () => {
  const stored = files.size
  const results = await Promise.all([
    upload(asha, {}, '%PDF-1.7'),
    upload(asha, {}, '\x89PNG'),
    upload(asha, {}, ''),
    upload(asha, { takenOn: '2027-02-31' }),
    upload(asha, { width: 0 }),
    upload(asha, { width: '' }),
    upload(asha, { caption: 'a'.repeat(301) }),
    upload(asha, { latitude: 46.62 }),
    upload(asha, { latitude: '', longitude: '' }),
    upload(asha, { latitude: 91, longitude: 8 }),
    upload(asha, { tripId: 'none' }),
    upload(asha, { userId: ravi.id }),
    upload(asha, {}, Buffer.concat([JPG, Buffer.alloc(2 * 1024 * 1024)])),
  ])

  assert.deepEqual(statuses(results), [...Array(12).fill(400), 413])
  assert.equal(files.size, stored)

  const [{ id }] = await list()
  const change = {
    caption: '',
    takenOn: '2027-01-09',
    latitude: null,
    longitude: null,
    isFavorite: false,
  }
  const wrong = await Promise.all(
    [{ latitude: 1 }, { isFavorite: 'yes' }, { isFavorite: undefined }].map(
      (fields) =>
        call(asha, 'PUT', `/memories/${id}`, { ...change, ...fields })
    )
  )
  assert.deepEqual(statuses(wrong), [400, 400, 400])
})

test("nobody can reach another user's photos or trips", async () => {
  const before = await list()
  const path = `/memories/${before[0].id}`
  const change = {
    caption: 'Mine',
    takenOn: '2027-01-09',
    latitude: null,
    longitude: null,
    isFavorite: false,
  }
  const results = await Promise.all([
    upload(ravi),
    call(ravi, 'PUT', path, change),
    call(ravi, 'DELETE', path),
    call(ravi, 'DELETE', `/trips/${tripId}`),
  ])

  assert.deepEqual(statuses(results), [404, 404, 404, 404])
  assert.deepEqual(await list(ravi), [])
  assert.deepEqual(await list(), before)
  assert.equal(
    (await api.request('GET', '/api/memories', {})).status,
    401
  )
})

test('the database refuses a photo for a trip of someone else', async () => {
  const trip = await newTrip(asha)
  const add = (user) =>
    prisma.memory.create({
      data: {
        userId: user.id,
        tripId: trip,
        filePath: `${user.id}/owner-check`,
        sizeBytes: 1,
        width: 1,
        height: 1,
        takenOn: new Date('2027-01-09'),
      },
    })

  // P2003: a foreign key doesn't match
  await assert.rejects(add(ravi), { code: 'P2003' })

  const { id } = await add(asha)
  await assert.rejects(
    prisma.memory.update({ where: { id }, data: { userId: ravi.id } }),
    { code: 'P2003' }
  )
  await prisma.memory.delete({ where: { id } })
})

test('nothing is lost or left behind when the storage is down', async () => {
  const before = await list()
  isStorageDown = true
  const results = await Promise.all([
    upload(asha),
    call(asha, 'DELETE', `/memories/${before[0].id}`),
    call(asha, 'DELETE', `/trips/${tripId}`),
    call(asha, 'DELETE', '/profile/data'),
  ])

  assert.deepEqual(statuses(results), [502, 502, 502, 502])
  isStorageDown = false
  assert.deepEqual(await list(), before)
})

test('photos go with their trip, and with all data', async () => {
  const otherTrip = await newTrip(asha)
  const { memory } = (await upload(asha, { tripId: otherTrip })).body

  assert.equal((await call(asha, 'DELETE', `/trips/${tripId}`)).status, 204)
  assert.deepEqual(await list(), [memory])
  assert.equal(filesOf(asha).length, 1)

  assert.equal((await call(asha, 'DELETE', '/profile/data')).status, 204)
  assert.deepEqual(filesOf(asha), [])
  assert.equal(await prisma.memory.count({ where: { userId: asha.id } }), 0)
})

test('a trip can have 100 photos', async () => {
  const trip = await newTrip(ravi)
  await prisma.memory.createMany({
    data: Array.from({ length: 100 }, (_, index) => ({
      userId: ravi.id,
      tripId: trip,
      filePath: `${ravi.id}/${index}.jpg`,
      sizeBytes: 1,
      width: 1,
      height: 1,
      takenOn: new Date('2027-01-09'),
    })),
  })

  assert.equal((await upload(ravi, { tripId: trip })).status, 409)
  assert.deepEqual(filesOf(ravi), [])
})
