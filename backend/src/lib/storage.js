import { StorageClient } from '@supabase/storage-js'
import { env } from '../config/env.js'
import { HttpError } from '../middleware/errors.js'

const LINK_SECONDS = 60
const TIMEOUT_MS = 30_000

// The secret key can open every file, so it must never leave the backend.
// Services check who owns a file before they call anything here.
function getBucket() {
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    throw new HttpError(
      503,
      'storage_off',
      "Uploading documents isn't set up yet."
    )
  }

  const client = new StorageClient(
    new URL('/storage/v1', env.SUPABASE_URL).href,
    {
      apikey: env.SUPABASE_SECRET_KEY,
      Authorization: `Bearer ${env.SUPABASE_SECRET_KEY}`,
    },
    (url, options) =>
      fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT_MS) })
  )

  return client.from(env.DOCUMENTS_BUCKET)
}

function check({ data, error }) {
  if (!error) return data

  // Never the path, which has the user's id in it
  console.error(`Storage failed: ${error.status ?? ''} ${error.name}`)
  throw new HttpError(
    502,
    'storage_failed',
    "We couldn't reach your files. Please try again."
  )
}

export async function saveFile(path, { bytes, mimeType }) {
  check(await getBucket().upload(path, bytes, { contentType: mimeType }))
}

// Files that are already gone are fine
export async function removeFiles(paths) {
  if (paths.length === 0) return

  check(await getBucket().remove(paths))
}

// A link that opens the file for one minute
export async function createFileLink(path) {
  const { signedUrl } = check(
    await getBucket().createSignedUrl(path, LINK_SECONDS)
  )

  return signedUrl
}
