// Checks backend/.env without ever printing a secret.
// Run from the project folder: node backend/scripts/check-env.mjs
import { fileURLToPath } from 'node:url'

process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)))

const env = process.env
const problems = []

function check(isOk, message) {
  if (!isOk) problems.push(message)
}

function checkDatabaseUrl(name, port) {
  const value = env[name]

  if (!value) {
    problems.push(`${name} is empty.`)
    return
  }

  check(
    !/\[?YOUR-PASSWORD\]?/i.test(value),
    `${name} still has the [YOUR-PASSWORD] placeholder.`
  )

  try {
    const url = new URL(value)
    check(/^postgres(ql)?:$/.test(url.protocol), `${name} should start with postgresql://`)
    check(url.port === port, `${name} should use port ${port}.`)
    check(url.password, `${name} has no password in it.`)
  } catch {
    problems.push(
      `${name} can't be read. If your password has symbols like @ # / ? they must be URL-encoded.`
    )
  }
}

const urlIsOk = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(env.SUPABASE_URL)

check(urlIsOk, 'SUPABASE_URL should look like https://abcdefgh.supabase.co')
check(env.SUPABASE_PUBLISHABLE_KEY, 'SUPABASE_PUBLISHABLE_KEY is empty.')
check(env.SUPABASE_SECRET_KEY, 'SUPABASE_SECRET_KEY is empty.')
check(
  !env.SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_secret_'),
  'SUPABASE_PUBLISHABLE_KEY contains the secret key. Swap the two keys.'
)
check(
  !env.SUPABASE_SECRET_KEY?.startsWith('sb_publishable_'),
  'SUPABASE_SECRET_KEY contains the publishable key. Swap the two keys.'
)
check(
  env.JWT_SECRET?.length >= 32,
  'JWT_SECRET needs at least 32 characters. See .env.example.'
)
check(
  Boolean(env.GOOGLE_CLIENT_ID) === Boolean(env.GOOGLE_CLIENT_SECRET),
  'Google login needs both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.'
)
check(
  !env.GOOGLE_CLIENT_ID ||
    env.GOOGLE_CLIENT_ID.endsWith('.apps.googleusercontent.com'),
  'GOOGLE_CLIENT_ID should end with .apps.googleusercontent.com'
)
checkDatabaseUrl('DATABASE_URL', '6543')
checkDatabaseUrl('DIRECT_URL', '5432')

// Ask Supabase whether it accepts the publishable key
if (urlIsOk && env.SUPABASE_PUBLISHABLE_KEY) {
  try {
    const response = await fetch(
      new URL('/auth/v1/settings', env.SUPABASE_URL),
      {
        headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY },
        signal: AbortSignal.timeout(10000),
      }
    )
    check(
      response.ok,
      `Supabase did not accept the publishable key (status ${response.status}).`
    )
  } catch {
    problems.push('Could not reach Supabase. Check SUPABASE_URL and your internet.')
  }
}

// Ask Gemini whether it accepts the key and has our model
if (env.GEMINI_API_KEY) {
  const model = env.GEMINI_MODEL || 'gemini-3.5-flash-lite'

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}`,
      {
        headers: { 'x-goog-api-key': env.GEMINI_API_KEY.trim() },
        signal: AbortSignal.timeout(10000),
      }
    )
    check(
      response.ok,
      `Gemini did not accept GEMINI_API_KEY for ${model} (status ${response.status}).`
    )
  } catch {
    problems.push('Could not reach Gemini. Check your internet.')
  }
} else {
  console.log('AI is off: GEMINI_API_KEY is empty.')
}

if (problems.length > 0) {
  console.log(`Not ready yet:\n${problems.map((problem) => `- ${problem}`).join('\n')}`)
  process.exitCode = 1
} else {
  console.log('Everything in backend/.env looks right.')
}
