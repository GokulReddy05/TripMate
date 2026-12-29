import { prisma } from '../lib/prisma.js'

// What the app may know about the logged-in user, or null if the account no
// longer exists. The database creates the row when someone signs up.
export function getAccount(id) {
  return prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true },
  })
}
