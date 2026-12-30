import { randomUUID } from 'node:crypto'
import { prisma } from '../lib/prisma.js'
import { photoStore } from '../lib/storage.js'
import { HttpError } from '../middleware/errors.js'

const MAX_PHOTOS_PER_TRIP = 100
// Long enough to look through the photos
const LINK_SECONDS = 60 * 60

const memoryFields = {
  id: true,
  tripId: true,
  filePath: true,
  width: true,
  height: true,
  caption: true,
  takenOn: true,
  latitude: true,
  longitude: true,
  isFavorite: true,
}

// Each photo gets a private link, all in one request to the storage. The path
// stays here.
async function toMemories(rows) {
  const links = await photoStore.createLinks(
    rows.map(({ filePath }) => filePath),
    LINK_SECONDS
  )

  return rows.map(({ filePath, takenOn, ...memory }) => ({
    ...memory,
    takenOn: takenOn.toISOString().slice(0, 10),
    // Null when the file is missing
    url: links.get(filePath) ?? null,
  }))
}

function memoryNotFound() {
  return new HttpError(
    404,
    'memory_not_found',
    "We couldn't find this photo."
  )
}

export async function listMemories(userId) {
  return toMemories(
    await prisma.memory.findMany({
      where: { userId },
      orderBy: [{ takenOn: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      select: memoryFields,
    })
  )
}

export async function addMemory(userId, details, file) {
  const { tripId, takenOn, ...rest } = details

  if ((await prisma.trip.count({ where: { id: tripId, userId } })) === 0) {
    throw new HttpError(404, 'trip_not_found', "We couldn't find this trip.")
  }

  if (
    (await prisma.memory.count({ where: { tripId } })) >= MAX_PHOTOS_PER_TRIP
  ) {
    throw new HttpError(
      409,
      'too_many_photos',
      `A trip can have up to ${MAX_PHOTOS_PER_TRIP} photos. Delete some to add more.`
    )
  }

  const filePath = `${userId}/${randomUUID()}.${file.extension}`
  await photoStore.save(filePath, file)

  try {
    const row = await prisma.memory.create({
      data: {
        ...rest,
        userId,
        tripId,
        filePath,
        sizeBytes: file.bytes.length,
        takenOn: new Date(takenOn),
      },
      select: memoryFields,
    })

    return (await toMemories([row]))[0]
  } catch (error) {
    // Nothing is kept when any step fails, so the user can simply try again
    await prisma.memory.deleteMany({ where: { filePath } })
    await photoStore.remove([filePath])
    throw error
  }
}

export async function updateMemory(userId, memoryId, { takenOn, ...rest }) {
  const { count } = await prisma.memory.updateMany({
    where: { id: memoryId, userId },
    data: { ...rest, takenOn: new Date(takenOn) },
  })

  if (count === 0) throw memoryNotFound()
}

// The file goes first. If that fails the photo stays in the list, so the user
// knows it still exists and can try again.
export async function deleteMemory(userId, memoryId) {
  const memory = await prisma.memory.findFirst({
    where: { id: memoryId, userId },
    select: { filePath: true },
  })

  if (!memory) throw memoryNotFound()

  await photoStore.remove([memory.filePath])
  await prisma.memory.deleteMany({ where: { id: memoryId, userId } })
}

// All photos of a user, or only those of one trip
export async function deleteMemories(userId, tripId) {
  const memories = await prisma.memory.findMany({
    where: { userId, tripId },
    select: { id: true, filePath: true },
  })

  await photoStore.remove(memories.map(({ filePath }) => filePath))
  await prisma.memory.deleteMany({
    where: { id: { in: memories.map(({ id }) => id) } },
  })
}
