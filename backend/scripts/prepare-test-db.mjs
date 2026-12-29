// Creates the test database if needed and applies new migrations to it
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

const envFile = new URL('../.env', import.meta.url)
process.loadEnvFile(envFile)
const realUrl = process.env.DIRECT_URL
await import('./use-test-db.mjs')
const testUrl = process.env.DIRECT_URL

async function withDatabase(connectionString, work) {
  const adapter = new PrismaPg({ connectionString, max: 1 })
  const prisma = new PrismaClient({ adapter })

  try {
    return await work(prisma)
  } finally {
    await prisma.$disconnect()
  }
}

await withDatabase(realUrl, async (prisma) => {
  const found =
    await prisma.$queryRaw`SELECT 1 FROM pg_database WHERE datname = 'tripmate_test'`

  if (found.length === 0) {
    await prisma.$executeRawUnsafe('CREATE DATABASE tripmate_test')
    console.log('Created the test database.')
  }
})

await withDatabase(testUrl, async (prisma) => {
  const found =
    await prisma.$queryRaw`SELECT 1 FROM pg_namespace WHERE nspname = 'auth'`

  // A stand-in for the Supabase table that older migrations use
  if (found.length === 0) {
    const file = new URL('../prisma/auth-stand-in.sql', import.meta.url)
    const statements = readFileSync(file, 'utf8').split(';')

    await prisma.$transaction(
      statements
        .filter((statement) => statement.trim())
        .map((statement) => prisma.$executeRawUnsafe(statement))
    )
  }
})

execSync('npx prisma migrate deploy', { stdio: 'pipe', env: process.env })
console.log('The test database is ready.')
