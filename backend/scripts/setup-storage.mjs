// Creates the private buckets for documents and photos: each has one for the app
// and one for testing.
// Safe to run again.
import { fileURLToPath } from 'node:url'
import { StorageClient } from '@supabase/storage-js'

process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)))

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env
const storage = new StorageClient(new URL('/storage/v1', SUPABASE_URL).href, {
  apikey: SUPABASE_SECRET_KEY,
  Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
})
const documents = {
  public: false,
  fileSizeLimit: 10 * 1024 * 1024,
  allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
}
const photos = {
  public: false,
  fileSizeLimit: 2 * 1024 * 1024,
  allowedMimeTypes: ['image/jpeg'],
}
const wanted = {
  documents,
  'documents-test': documents,
  memories: photos,
  'memories-test': photos,
}

const { data: buckets, error } = await storage.listBuckets()
if (error) throw error

for (const [name, options] of Object.entries(wanted)) {
  const found = buckets.find((bucket) => bucket.name === name)

  if (!found) {
    const { error } = await storage.createBucket(name, options)
    if (error) throw error
  } else if (found.public) {
    throw new Error(`The bucket "${name}" is public. Make it private first.`)
  }

  console.log(`${name}: ${found ? 'already there' : 'created'}, private`)
}
