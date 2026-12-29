import { createClient } from '@supabase/supabase-js'
import { env } from '../config/env.js'

// A client remembers whoever logs in through it, so every login, signup and
// renewal needs a new one. Sharing one could mix up two users.
// `storage` is only needed for logins that continue in a later request.
export function createAuthClient(storage) {
  return createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: Boolean(storage),
      storage,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      // Keeps tokens out of links, for emails and for Google
      flowType: 'pkce',
    },
  })
}

// Only for checking tokens, never for logging in
export const tokenClient = createAuthClient()
