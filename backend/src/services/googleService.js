import { env } from '../config/env.js'
import { createAuthClient } from '../lib/supabase.js'

const CALLBACK_PATH = '/api/auth/google/callback'

// Supabase's client keeps the PKCE secret in here while the user is at Google
function createMemoryStorage(items = {}) {
  return {
    items,
    getItem: (key) => items[key] ?? null,
    setItem: (key, value) => {
      items[key] = value
    },
    removeItem: (key) => {
      delete items[key]
    },
  }
}

// Whether Google is turned on in the Supabase dashboard
export async function isGoogleReady() {
  const response = await fetch(`${env.SUPABASE_URL}/auth/v1/settings`, {
    headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY },
    signal: AbortSignal.timeout(10_000),
  })

  if (!response.ok) {
    throw new Error(`Supabase settings failed (status ${response.status})`)
  }

  const { external } = await response.json()

  return external.google === true
}

// OAuth 2.0 authorization code flow with PKCE, through Supabase. The secrets
// go in a cookie, so only the browser that started the login can finish it.
export async function startGoogleLogin(origin) {
  const storage = createMemoryStorage()
  const { data, error } = await createAuthClient(storage).auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: origin + CALLBACK_PATH,
      skipBrowserRedirect: true,
      queryParams: { prompt: 'select_account' },
    },
  })

  if (error) throw error

  return { url: data.url, secrets: storage.items }
}

export async function finishGoogleLogin({ code, secrets }) {
  const client = createAuthClient(createMemoryStorage({ ...secrets }))
  const { data, error } = await client.auth.exchangeCodeForSession(code)

  if (error) throw error

  return data.session
}
