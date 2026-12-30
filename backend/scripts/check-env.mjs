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
  env.DATA_KEY?.length >= 32,
  'DATA_KEY is missing. Run "npm run data-key" to add one.'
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

// Ask each AI service whether it accepts its key
const aiServices = [
  {
    name: 'GEMINI_API_KEY',
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite',
    getHeaders: (key) => ({ 'x-goog-api-key': key }),
  },
  {
    name: 'GROQ_API_KEY',
    url: 'https://api.groq.com/openai/v1/models/openai/gpt-oss-120b',
    getHeaders: (key) => ({ Authorization: `Bearer ${key}` }),
  },
]

for (const { name, url, getHeaders } of aiServices) {
  const key = env[name]?.trim()

  if (!key) {
    console.log(`${name} is empty (optional).`)
    continue
  }

  try {
    const response = await fetch(url, {
      headers: getHeaders(key),
      signal: AbortSignal.timeout(10000),
    })
    check(response.ok, `${name} was not accepted (status ${response.status}).`)
  } catch {
    problems.push(`Could not check ${name}. Check your internet.`)
  }
}

if (problems.length > 0) {
  console.log(`Not ready yet:\n${problems.map((problem) => `- ${problem}`).join('\n')}`)
  process.exitCode = 1
} else {
  console.log('Everything in backend/.env looks right.')
}
