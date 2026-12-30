import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

// Codes from authenticator apps: RFC 6238, with what every app supports
const STEP_SECONDS = 30
const DIGITS = 6
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

// Random letters and digits that are easy to type. 32 of them are 160 bits.
export function createBase32(length) {
  // 256 is a multiple of 32, so every character is equally likely
  return [...randomBytes(length)].map((byte) => ALPHABET[byte % 32]).join('')
}

function decodeBase32(text) {
  const bits = [...text]
    .map((letter) => ALPHABET.indexOf(letter).toString(2).padStart(5, '0'))
    .join('')

  return Buffer.from(
    bits.match(/.{8}/g).map((byte) => Number.parseInt(byte, 2))
  )
}

export const getStep = (time = Date.now()) =>
  Math.floor(time / 1000 / STEP_SECONDS)

export function createCode(secret, step) {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(step))
  const hash = createHmac('sha1', decodeBase32(secret)).update(counter).digest()
  const number = hash.readUInt32BE(hash.at(-1) & 15) & 0x7fffffff

  return String(number % 10 ** DIGITS).padStart(DIGITS, '0')
}

// The step a code belongs to, or null. One step early or late is fine, because
// clocks differ and typing takes time.
export function findStep(secret, code) {
  if (!/^\d{6}$/.test(code)) return null

  const now = getStep()

  return (
    [now, now - 1, now + 1].find((step) =>
      timingSafeEqual(Buffer.from(createCode(secret, step)), Buffer.from(code))
    ) ?? null
  )
}

// What the QR code contains
export function createTotpUrl(secret, email) {
  const label = encodeURIComponent(`TripMate:${email}`)

  return `otpauth://totp/${label}?secret=${secret}&issuer=TripMate`
}
