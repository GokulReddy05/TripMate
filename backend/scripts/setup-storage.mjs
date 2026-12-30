// Creates the private buckets for documents: one for the app, one for testing.
// Safe to run again.
import { fileURLToPath } from 'node:url'
import { StorageClient } from '@supabase/storage-js'

process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)))

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env
const storage = new StorageClient(new URL('/storage/v1', SUPABASE_URL).href, {
  apikey: SUPABASE_SECRET_KEY,
  Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
})
const options = {
  public: false,
  fileSizeLimit: 10 * 1024 * 1024,
  allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
}

const { data: buckets, error } = await storage.listBuckets()
if (error) throw error

for (const name of ['documents', 'documents-test']) {
  const found = buckets.find((bucket) => bucket.name === name)

  if (!found) {
    const { error } = await storage.createBucket(name, options)
    if (error) throw error
  } else if (found.public) {
    throw new Error(`The bucket "${name}" is public. Make it private first.`)
  }

  console.log(`${name}: ${found ? 'already there' : 'created'}, private`)
}
