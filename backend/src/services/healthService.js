import { prisma } from '../lib/prisma.js'

export async function isDatabaseReady() {
  try {
    await prisma.$queryRaw`SELECT 1`
    return true
  } catch (error) {
    console.error('Database check failed:', error.code ?? error.name)
    return false
  }
}
