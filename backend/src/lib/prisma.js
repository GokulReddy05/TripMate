import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import { env } from '../config/env.js'

const adapter = new PrismaPg({
  connectionString: env.DATABASE_URL,
  // Supabase's free plan has few connections, so keep the pool small
  max: 5,
  connectionTimeoutMillis: 10_000,
})

export const prisma = new PrismaClient({
  adapter,
  // Never loaded unless a query asks for it
  omit: { user: { password: true, passportNumber: true } },
})
