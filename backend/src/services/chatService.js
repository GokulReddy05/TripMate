import { prisma } from '../lib/prisma.js'

const MAX_SAVED_MESSAGES = 100
const MAX_ANSWER_LENGTH = 8000

const messageFields = { id: true, role: true, text: true, createdAt: true }

// Oldest first
export async function listMessages(userId, limit = MAX_SAVED_MESSAGES) {
  const newestFirst = await prisma.chatMessage.findMany({
    where: { userId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit,
    select: messageFields,
  })

  return newestFirst.reverse()
}

// Both messages are saved together, as part of the caller's transaction
export async function saveMessages(tx, userId, { text, askedAt, reply }) {
  const question = await tx.chatMessage.create({
    data: { userId, role: 'user', text, createdAt: askedAt },
    select: messageFields,
  })
  const answer = await tx.chatMessage.create({
    data: {
      userId,
      role: 'assistant',
      text: reply.slice(0, MAX_ANSWER_LENGTH),
      createdAt: new Date(),
    },
    select: messageFields,
  })

  // Keep only the newest messages, so the table can't grow without end
  await tx.$executeRaw`
    DELETE FROM chat_messages
    WHERE user_id = ${userId}::uuid AND id NOT IN (
      SELECT id FROM chat_messages
      WHERE user_id = ${userId}::uuid
      ORDER BY created_at DESC, id DESC
      LIMIT ${MAX_SAVED_MESSAGES}
    )
  `

  return [question, answer]
}

export async function clearMessages(userId) {
  await prisma.chatMessage.deleteMany({ where: { userId } })
}
