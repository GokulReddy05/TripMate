// Load this before the app to use the test database and the test buckets instead
// of the real ones:
// node --import ./scripts/use-test-db.mjs ...
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const TEST_DATABASE = 'tripmate_test'
const envFile = fileURLToPath(new URL('../.env', import.meta.url))

if (existsSync(envFile)) process.loadEnvFile(envFile)

process.env.DOCUMENTS_BUCKET = 'documents-test'
process.env.MEMORIES_BUCKET = 'memories-test'
// Test data is never encrypted with the real key
process.env.DATA_KEY = 'only-for-tests-only-for-tests-only-for-tests'

for (const name of ['DATABASE_URL', 'DIRECT_URL']) {
  if (!process.env[name]) throw new Error(`${name} is missing in backend/.env`)

  // Same server and password, but a separate database
  const url = new URL(process.env[name])
  url.pathname = `/${TEST_DATABASE}`
  // Settings that are already here win over the ones in .env
  process.env[name] = url.href
}
