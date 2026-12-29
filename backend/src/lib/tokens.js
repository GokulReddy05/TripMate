import { createHash, randomBytes } from 'node:crypto'
import { errors, jwtVerify, SignJWT } from 'jose'
import { env } from '../config/env.js'

const ISSUER = 'tripmate'
const secret = new TextEncoder().encode(env.JWT_SECRET)

export const ACCESS_TOKEN_SECONDS = 15 * 60

export function createAccessToken(userId) {
  return new SignJWT()
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(ISSUER)
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_SECONDS}s`)
    .sign(secret)
}

// Returns the user's id, or null for a missing, forged or expired token
export async function readAccessToken(token) {
  if (!token) return null

  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ['HS256'],
      issuer: ISSUER,
      requiredClaims: ['sub', 'exp'],
    })

    return payload.sub
  } catch (error) {
    if (error instanceof errors.JOSEError) return null
    throw error
  }
}

export function createRandomToken() {
  return randomBytes(32).toString('base64url')
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('base64url')
}
