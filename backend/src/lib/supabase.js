import { createClient } from '@supabase/supabase-js'
import { env } from '../config/env.js'

const options = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
    // Keeps tokens out of the link in the confirmation email
    flowType: 'pkce',
  },
}

// A client remembers whoever logs in through it, so every login, signup and
// renewal needs a new one. Sharing one could mix up two users.
export function createAuthClient() {
  return createClient(
    env.SUPABASE_URL,
    env.SUPABASE_PUBLISHABLE_KEY,
    options
  )
}

// Only for checking tokens, never for logging in
export const tokenClient = createAuthClient()
