import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

process.env.NODE_ENV = 'test'

const { app } = await import('../src/server.js')
const { env } = await import('../src/config/env.js')
const { createAuthClient } = await import('../src/lib/supabase.js')
const { prisma } = await import('../src/lib/prisma.js')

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
      body: typeof body === 'object' ? JSON.stringify(body) : body,
    })
    const text = await res.text()

    return {
      status: res.status,
      headers: res.headers,
      cookies: res.headers.getSetCookie(),
      body: text ? JSON.parse(text) : null,
    }
  }

  async function stop() {
    server.closeAllConnections()
    server.close()
    await prisma.$disconnect()
  }

  return { request, stop }
}

// A real Supabase account that the test must remove afterwards
export async function createTestUser() {
  const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const email = `test-${randomUUID()}@example.com`
  const password = randomUUID()
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name: 'Test Traveller' },
  })
  if (created.error) throw created.error

  const { id } = created.data.user

  async function remove() {
    await prisma.profile.deleteMany({ where: { id } })
    const { error } = await admin.auth.admin.deleteUser(id)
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
