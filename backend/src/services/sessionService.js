import { prisma } from '../lib/prisma.js'
import {
  ACCESS_TOKEN_SECONDS,
  createAccessToken,
  createRandomToken,
  hashToken,
} from '../lib/tokens.js'

const SESSION_DAYS = 30

async function createAccess(userId) {
  return {
    accessToken: await createAccessToken(userId),
    accessSeconds: ACCESS_TOKEN_SECONDS,
  }
}

export async function startSession(userId) {
  const refreshToken = createRandomToken()
  const now = new Date()
  const expiresAt = new Date(now)
  expiresAt.setUTCDate(expiresAt.getUTCDate() + SESSION_DAYS)

  await prisma.$transaction([
    prisma.session.deleteMany({ where: { userId, expiresAt: { lt: now } } }),
    prisma.session.create({
      data: { userId, tokenHash: hashToken(refreshToken), expiresAt },
    }),
    prisma.user.update({ where: { id: userId }, data: { lastLoginAt: now } }),
  ])

  return { ...(await createAccess(userId)), refreshToken, expiresAt }
}

// Returns the user's id and a new access token, or null when the session has
// ended
export async function renewAccess(refreshToken) {
  if (!refreshToken) return null

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(refreshToken) },
  })

  if (!session || session.expiresAt <= new Date()) return null

  return {
    userId: session.userId,
    access: await createAccess(session.userId),
  }
}

// Every login of a user except the one with this token
const otherSessions = (userId, refreshToken) => ({
  userId,
  ...(refreshToken && { tokenHash: { not: hashToken(refreshToken) } }),
})

export function countOtherSessions(userId, refreshToken) {
  return prisma.session.count({
    where: {
      ...otherSessions(userId, refreshToken),
      expiresAt: { gt: new Date() },
    },
  })
}

export async function endOtherSessions(userId, refreshToken) {
  await prisma.session.deleteMany({
    where: otherSessions(userId, refreshToken),
  })
}

export async function endSession(refreshToken) {
  if (!refreshToken) return

  await prisma.session.deleteMany({
    where: { tokenHash: hashToken(refreshToken) },
  })
}
