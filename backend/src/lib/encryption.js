import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
} from 'node:crypto'
import { env } from '../config/env.js'

const VERSION = 'v1'
const key = Buffer.from(
  hkdfSync('sha256', env.DATA_KEY, '', 'tripmate-private-data', 32)
)

// For private text that has to be readable again, unlike a password. The
// context, such as 'passport:<user id>', must be the same when decrypting, so
// a value copied to another user or column is useless.
export function encrypt(text, context) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(Buffer.from(context))
  const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])

  return [
    VERSION,
    ...[iv, cipher.getAuthTag(), data].map((part) =>
      part.toString('base64url')
    ),
  ].join('.')
}

// Throws when the value was changed, or encrypted with another key
export function decrypt(value, context) {
  const [version, ...parts] = value.split('.')
  if (version !== VERSION) throw new Error('Unknown kind of encryption')

  const [iv, tag, data] = parts.map((part) => Buffer.from(part, 'base64url'))
  const decipher = createDecipheriv('aes-256-gcm', key, iv, {
    authTagLength: 16,
  })
  decipher.setAAD(Buffer.from(context))
  decipher.setAuthTag(tag)

  return Buffer.concat([decipher.update(data), decipher.final()]).toString()
}
