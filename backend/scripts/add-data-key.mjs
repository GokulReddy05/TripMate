// Adds a random DATA_KEY to backend/.env when it has none, without showing it.
// Safe to run again: a key that is there is never changed, because everything
// encrypted with it would be lost.
import { randomBytes } from 'node:crypto'
import { appendFileSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const file = fileURLToPath(new URL('../.env', import.meta.url))
const text = readFileSync(file, 'utf8')

if (/^DATA_KEY=\S/m.test(text)) {
  console.log('DATA_KEY is already there.')
} else {
  const key = randomBytes(48).toString('base64url')

  // The last line wins, also after an empty DATA_KEY=
  appendFileSync(
    file,
    `${text.endsWith('\n') ? '' : '\n'}\n# Encrypts passport numbers and two-factor secrets. Keep a copy somewhere safe.\nDATA_KEY=${key}\n`
  )
  console.log('Added a new DATA_KEY to backend/.env.')
}
