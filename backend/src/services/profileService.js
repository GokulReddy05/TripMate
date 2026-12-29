import { prisma } from '../lib/prisma.js'

const MAX_NAME_LENGTH = 40

// Returns the user's profile, creating it the first time they log in
export async function getOrCreateProfile({ id, email, name }) {
  const profile = await prisma.profile.findUnique({ where: { id } })
  if (profile) return profile

  const newName =
    (typeof name === 'string' && name.trim()) || email.split('@')[0]

  return prisma.profile.upsert({
    where: { id },
    create: { id, name: newName.slice(0, MAX_NAME_LENGTH) },
    // Another request may have created it a moment ago
    update: {},
  })
}
