import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'prisma/config'

const envFile = fileURLToPath(new URL('./.env', import.meta.url))

if (existsSync(envFile)) {
  process.loadEnvFile(envFile)
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Migrations need the session connection, not the pooled one the app uses.
  // Generating the client needs no database, so the link may be missing.
  datasource: { url: process.env.DIRECT_URL ?? '' },
})
