import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'prisma/config'

const envFile = fileURLToPath(new URL('./.env', import.meta.url))

if (existsSync(envFile)) {
  process.loadEnvFile(envFile)
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  experimental: { externalTables: true },
  migrations: {
    path: 'prisma/migrations',
    // New migrations are tried out in an empty temporary database, which
    // needs a stand-in for the Supabase table our migrations use
    initShadowDb: readFileSync(
      new URL('./prisma/auth-stand-in.sql', import.meta.url),
      'utf8'
    ),
  },
  // Migrations need the session connection, not the pooled one the app uses.
  // Generating the client needs no database, so the link may be missing.
  datasource: { url: process.env.DIRECT_URL ?? '' },
})
