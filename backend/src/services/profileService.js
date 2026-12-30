import { decrypt, encrypt } from '../lib/encryption.js'
import { prisma } from '../lib/prisma.js'
import { deleteDocuments } from './documentService.js'
import { deleteMemories } from './memoryService.js'

const profileFields = {
  name: true,
  homeCity: true,
  about: true,
  travelType: true,
  timeFormat: true,
  nationality: true,
  gender: true,
  passportNumber: true,
  currency: true,
  timeZone: true,
  notifyTrips: true,
  notifyDocuments: true,
  notifyToDos: true,
  createdAt: true,
  savedPlaces: { orderBy: { createdAt: 'asc' }, select: { placeId: true } },
}

const getContext = (userId) => `passport:${userId}`

// Only the end of the passport number, enough to recognise it
function getPassportEnding(userId, encrypted) {
  if (!encrypted) return ''

  try {
    return decrypt(encrypted, getContext(userId)).slice(-3)
  } catch (error) {
    // With a wrong DATA_KEY the rest of the profile still works
    console.error('A passport number could not be read:', error.message)
    return ''
  }
}

function toProfile(userId, user) {
  const { savedPlaces, passportNumber, createdAt, ...profile } = user

  return {
    ...profile,
    passportEnding: getPassportEnding(userId, passportNumber),
    joinedAt: createdAt.toISOString(),
    savedPlaces: savedPlaces.map(({ placeId }) => placeId),
  }
}

export async function getProfile(userId) {
  return toProfile(
    userId,
    await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: profileFields,
    })
  )
}

// The whole number, only for its owner and only when they ask for it
export async function getPassportNumber(userId) {
  const { passportNumber } = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { passportNumber: true },
  })

  return passportNumber ? decrypt(passportNumber, getContext(userId)) : ''
}

export async function updateProfile(userId, { passportNumber, ...changes }) {
  const data = { ...changes }

  // Undefined leaves it as it is
  if (passportNumber !== undefined) {
    data.passportNumber = passportNumber
      ? encrypt(passportNumber, getContext(userId))
      : null
  }

  return toProfile(
    userId,
    await prisma.user.update({
      where: { id: userId },
      data,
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
        nationality: '',
        gender: '',
        passportNumber: null,
        currency: '',
        timeZone: '',
        notifyTrips: true,
        notifyDocuments: true,
        notifyToDos: true,
      },
    }),
  ])
}
