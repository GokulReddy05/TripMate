import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

process.env.NODE_ENV = 'test'

const { app } = await import('../src/server.js')
const { env } = await import('../src/config/env.js')
const { prisma } = await import('../src/lib/prisma.js')
const { createAuthClient } = await import('../src/lib/supabase.js')

export const ORIGIN = env.APP_ORIGINS[0]

// Starts an app on a free port and returns a function for calling it
export async function startServer(testApp = app) {
  const server = await new Promise((resolve) => {
    const started = testApp.listen(0, () => resolve(started))
  })
  const baseUrl = `http://localhost:${server.address().port}`

  async function request(method, path, { body, cookie, origin = ORIGIN } = {}) {
    const headers = { 'Content-Type': 'application/json' }
    if (origin) headers.Origin = origin
    if (cookie) headers.Cookie = cookie

    const res = await fetch(baseUrl + path, {
      method,
      headers,
      redirect: 'manual',
      body: typeof body === 'object' ? JSON.stringify(body) : body,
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

// 'a=1; b=2' from the cookies a response set
export function toCookieHeader(cookies) {
  return cookies.map((cookie) => cookie.split(';')[0]).join('; ')
}

// A real Supabase account that the test must remove afterwards
export async function createTestUser(metadata = { name: 'Test Traveller' }) {
  const { admin } = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).auth
  const email = `test-${randomUUID()}@example.com`
  const password = randomUUID()
  const created = await admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: metadata,
  })
  if (created.error) throw created.error

  const { id } = created.data.user

  async function remove() {
    const { error } = await admin.deleteUser(id)
    if (error) throw error
  }

  const { data, error } = await createAuthClient().auth.signInWithPassword({
    email,
    password,
  })
  if (error) {
    await remove()
    throw error
  }

  return { id, email, password, session: data.session, remove }
}
