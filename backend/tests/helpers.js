import { randomUUID } from 'node:crypto'

process.env.NODE_ENV = 'test'
// Google itself is replaced by a stand-in in the tests
process.env.GOOGLE_CLIENT_ID = 'test-client-id'
process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret'
// So are the AI services
process.env.GEMINI_API_KEY = 'test-gemini-key'
process.env.GROQ_API_KEY = 'test-groq-key'

const { app } = await import('../src/server.js')
const { env } = await import('../src/config/env.js')
const { prisma } = await import('../src/lib/prisma.js')
const { signUp } = await import('../src/services/authService.js')

// A last check, so tests can never write to the real database
const [database] = await prisma.$queryRaw`SELECT current_database() AS name`

if (database.name !== 'tripmate_test') {
  throw new Error('Use "npm test", which runs on the test database.')
}

if (
  env.DOCUMENTS_BUCKET !== 'documents-test' ||
  env.MEMORIES_BUCKET !== 'memories-test'
) {
  throw new Error('Use "npm test", which uses the test buckets.')
}

export const ORIGIN = env.APP_ORIGINS[0]

// Starts an app on a free port and returns a function for calling it
export async function startServer(testApp = app) {
  const server = await new Promise((resolve) => {
    const started = testApp.listen(0, () => resolve(started))
  })
  const baseUrl = `http://localhost:${server.address().port}`

  async function request(method, path, { body, cookie, origin = ORIGIN } = {}) {
    const isForm = body instanceof FormData
    // fetch sets the type of a form itself
    const headers = isForm ? {} : { 'Content-Type': 'application/json' }
    if (origin) headers.Origin = origin
    if (cookie) headers.Cookie = cookie

    const res = await fetch(baseUrl + path, {
      method,
      headers,
      redirect: 'manual',
      body: typeof body === 'object' && !isForm ? JSON.stringify(body) : body,
    })
    const text = await res.text()

    return {
      status: res.status,
      headers: res.headers,
      cookies: res.headers.getSetCookie(),
      body: text.startsWith('{') ? JSON.parse(text) : null,
    }
  }

  async function stop() {
    server.closeAllConnections()
    server.close()
    await prisma.$disconnect()
  }

  return { request, stop }
}

export function createTestEmail() {
  return `test-${randomUUID()}@example.com`
}

export async function removeTestUser(email) {
  await prisma.user.deleteMany({ where: { email } })
}

// 'a=1; b=2' from the cookies a response set
export function toCookieHeader(cookies) {
  return cookies.map((cookie) => cookie.split(';')[0]).join('; ')
}

// A real account that the test must remove afterwards
export async function createTestUser() {
  const email = createTestEmail()
  const password = randomUUID()
  const { user, session } = await signUp({
    name: 'Test Traveller',
    email,
    password,
  })

  return { ...user, password, session, remove: () => removeTestUser(email) }
}
