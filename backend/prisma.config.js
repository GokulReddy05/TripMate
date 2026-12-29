import { existsSync } from 'node:fs'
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
    initShadowDb: `
      CREATE SCHEMA auth;
      CREATE TABLE auth.users (
        id uuid PRIMARY KEY,
        email text,
        encrypted_password text,
        email_confirmed_at timestamptz,
        last_sign_in_at timestamptz,
        raw_user_meta_data jsonb
      );
    `,
  },
  // Migrations need the session connection, not the pooled one the app uses.
  // Generating the client needs no database, so the link may be missing.
  datasource: { url: process.env.DIRECT_URL ?? '' },
})
