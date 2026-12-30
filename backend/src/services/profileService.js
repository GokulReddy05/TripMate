import { prisma } from '../lib/prisma.js'
import { deleteDocuments } from './documentService.js'
import { deleteMemories } from './memoryService.js'

const profileFields = {
  name: true,
  homeCity: true,
  about: true,
  travelType: true,
  timeFormat: true,
  savedPlaces: { orderBy: { createdAt: 'asc' }, select: { placeId: true } },
}

function toProfile({ savedPlaces, ...profile }) {
  return { ...profile, savedPlaces: savedPlaces.map(({ placeId }) => placeId) }
}

export async function getProfile(userId) {
  return toProfile(
    await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: profileFields,
    })
  )
}

export async function updateProfile(userId, changes) {
  return toProfile(
    await prisma.user.update({
      where: { id: userId },
      data: changes,
      select: profileFields,
    })
  )
}

export async function savePlace(userId, placeId) {
  await prisma.savedPlace.createMany({
    data: { userId, placeId },
    skipDuplicates: true,
  })
}

export async function removePlace(userId, placeId) {
  await prisma.savedPlace.deleteMany({ where: { userId, placeId } })
}

// Empties the account but keeps it, so the user can start again
export async function deleteData(userId) {
  await deleteDocuments(userId)
  await deleteMemories(userId)

  await prisma.$transaction([
    prisma.trip.deleteMany({ where: { userId } }),
    prisma.savedPlace.deleteMany({ where: { userId } }),
    prisma.chatMessage.deleteMany({ where: { userId } }),
    prisma.aiItinerary.deleteMany({ where: { userId } }),
    prisma.user.update({
      where: { id: userId },
      data: {
        homeCity: '',
        about: '',
        travelType: 'Couple',
        timeFormat: '24h',
      },
    }),
  ])
}
