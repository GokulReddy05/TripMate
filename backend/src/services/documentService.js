import { randomUUID } from 'node:crypto'
import { prisma } from '../lib/prisma.js'
import { documentStore } from '../lib/storage.js'
import { HttpError } from '../middleware/errors.js'

const MAX_DOCUMENTS = 40
const LINK_SECONDS = 60

const documentFields = {
  id: true,
  tripId: true,
  type: true,
  name: true,
  mimeType: true,
  sizeBytes: true,
  expiresOn: true,
}

function toDocument({ expiresOn, ...document }) {
  return {
    ...document,
    expiresOn: expiresOn?.toISOString().slice(0, 10) ?? null,
  }
}

async function checkTrip(userId, tripId) {
  if ((await prisma.trip.count({ where: { id: tripId, userId } })) === 0) {
    throw new HttpError(404, 'trip_not_found', "We couldn't find this trip.")
  }
}

async function findFilePath(userId, { tripId, documentId }) {
  const document = await prisma.document.findFirst({
    where: { id: documentId, tripId, userId },
    select: { filePath: true },
  })

  if (!document) {
    throw new HttpError(
      404,
      'document_not_found',
      "We couldn't find this document."
    )
  }

  return document.filePath
}

export async function listDocuments(userId, tripId) {
  await checkTrip(userId, tripId)

  const documents = await prisma.document.findMany({
    where: { userId, tripId },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: documentFields,
  })

  return documents.map(toDocument)
}

// Those that run out, for trips that aren't over yet. A day is added, because
// it can still be yesterday where the user is.
export async function listExpiringDocuments(userId) {
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const documents = await prisma.document.findMany({
    where: {
      userId,
      expiresOn: { not: null },
      trip: { endDate: { gte: new Date(yesterday.toISOString().slice(0, 10)) } },
    },
    orderBy: [{ expiresOn: 'asc' }, { id: 'asc' }],
    select: documentFields,
  })

  return documents.map(toDocument)
}

export async function addDocument(userId, tripId, details, file) {
  const { type, name, expiresOn } = details

  await checkTrip(userId, tripId)

  if ((await prisma.document.count({ where: { userId } })) >= MAX_DOCUMENTS) {
    throw new HttpError(
      409,
      'too_many_documents',
      `You can keep up to ${MAX_DOCUMENTS} documents. Delete some to add more.`
    )
  }

  // The file's own name can be private, so it is not part of the path
  const filePath = `${userId}/${randomUUID()}.${file.extension}`

  await documentStore.save(filePath, file)

  try {
    return toDocument(
      await prisma.document.create({
        data: {
          userId,
          tripId,
          type,
          name,
          filePath,
          mimeType: file.mimeType,
          sizeBytes: file.bytes.length,
          expiresOn: expiresOn && new Date(expiresOn),
        },
        select: documentFields,
      })
    )
  } catch (error) {
    // For example when the trip was deleted in the meantime
    await documentStore.remove([filePath])
    throw error
  }
}

export async function getDocumentLink(userId, params) {
  return documentStore.createLink(
    await findFilePath(userId, params),
    LINK_SECONDS
  )
}

// The file goes first. If that fails the document stays in the list, so the
// user knows it still exists and can try again.
export async function deleteDocument(userId, params) {
  await documentStore.remove([await findFilePath(userId, params)])
  await prisma.document.deleteMany({
    where: { id: params.documentId, userId },
  })
}

// All documents of a user, or only those of one trip
export async function deleteDocuments(userId, tripId) {
  const documents = await prisma.document.findMany({
    where: { userId, tripId },
    select: { id: true, filePath: true },
  })

  await documentStore.remove(documents.map(({ filePath }) => filePath))
  await prisma.document.deleteMany({
    where: { id: { in: documents.map(({ id }) => id) } },
  })
}
