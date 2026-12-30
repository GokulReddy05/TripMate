import { StorageClient } from '@supabase/storage-js'
import { env } from '../config/env.js'
import { HttpError } from '../middleware/errors.js'

const TIMEOUT_MS = 30_000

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

// The files of one private bucket. The secret key can open every file, so it
// must never leave the backend. Services check who owns a file before they call
// anything here.
function createStore(bucket) {
  function getBucket() {
    if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
      throw new HttpError(
        503,
        'storage_off',
        "Uploading files isn't set up yet."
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

    return client.from(bucket)
  }

  return {
    async save(path, { bytes, mimeType }) {
      check(await getBucket().upload(path, bytes, { contentType: mimeType }))
    },

    // Files that are already gone are fine
    async remove(paths) {
      if (paths.length === 0) return

      check(await getBucket().remove(paths))
    },

    // A link that opens the file until it runs out
    async createLink(path, seconds) {
      return check(await getBucket().createSignedUrl(path, seconds)).signedUrl
    },

    // Path -> link, without the files that are missing
    async createLinks(paths, seconds) {
      if (paths.length === 0) return new Map()

      const links = check(await getBucket().createSignedUrls(paths, seconds))

      return new Map(
        links
          .filter(({ signedUrl }) => signedUrl)
          .map(({ path, signedUrl }) => [path, signedUrl])
      )
    },
  }
}

export const documentStore = createStore(env.DOCUMENTS_BUCKET)
export const photoStore = createStore(env.MEMORIES_BUCKET)
