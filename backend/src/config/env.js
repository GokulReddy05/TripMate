import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

const envFile = fileURLToPath(new URL('../../.env', import.meta.url))

// Hosting services set real environment variables instead of using a file
if (existsSync(envFile)) {
  process.loadEnvFile(envFile)
}

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(4000),
  // Addresses the app is opened from, separated by commas. Render sets its own
  // address for the app in RENDER_EXTERNAL_URL.
  APP_ORIGINS: z
    .string()
    .default(
      process.env.RENDER_EXTERNAL_URL ??
        'http://localhost:5173,http://localhost:5174'
    )
    .transform((value) => value.split(',').map((origin) => origin.trim())),
  // Number of proxies in front of the server, needed for correct client IPs
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  DATABASE_URL: z.string().min(1),
  // Signs the login tokens
  JWT_SECRET: z.string().min(32),
  // Encrypts passport numbers and two-factor secrets
  DATA_KEY: z.string().min(32),
  // Google login is off while these are empty
  GOOGLE_CLIENT_ID: z.string().trim().default(''),
  GOOGLE_CLIENT_SECRET: z.string().trim().default(''),
  // AI features need at least one of these. With both, one covers for the
  // other when it is busy.
  GEMINI_API_KEY: z.string().trim().default(''),
  GROQ_API_KEY: z.string().trim().default(''),
  // Documents and photos can't be uploaded while these are empty
  SUPABASE_URL: z.string().trim().default(''),
  SUPABASE_SECRET_KEY: z.string().trim().default(''),
  DOCUMENTS_BUCKET: z.string().trim().default('documents'),
  MEMORIES_BUCKET: z.string().trim().default('memories'),
})

const result = schema.safeParse(process.env)

if (!result.success) {
  // Names only, so a bad value never reaches the logs
  const names = result.error.issues.map((issue) => issue.path.join('.'))
  throw new Error(`Missing or invalid settings: ${names.join(', ')}`)
}

export const env = result.data
export const isProduction = env.NODE_ENV === 'production'
