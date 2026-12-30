import { createHash, randomBytes } from 'node:crypto'
import { errors, jwtVerify, SignJWT } from 'jose'
import { env } from '../config/env.js'

const ISSUER = 'tripmate'
// Another issuer, so this one can never be used as a login
const CODE_ISSUER = 'tripmate-code'
const secret = new TextEncoder().encode(env.JWT_SECRET)

export const ACCESS_TOKEN_SECONDS = 15 * 60
export const CODE_TOKEN_SECONDS = 5 * 60

function createToken(userId, issuer, seconds) {
  return new SignJWT()
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(issuer)
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${seconds}s`)
    .sign(secret)
}

export const createAccessToken = (userId) =>
  createToken(userId, ISSUER, ACCESS_TOKEN_SECONDS)

// For a user who gave the right password and still has to enter a code
export const createCodeToken = (userId) =>
  createToken(userId, CODE_ISSUER, CODE_TOKEN_SECONDS)

// Returns the user's id, or null for a missing, forged or expired token
async function readToken(token, issuer) {
  if (!token) return null

  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ['HS256'],
      issuer,
      requiredClaims: ['sub', 'exp'],
    })

    return payload.sub
  } catch (error) {
    if (error instanceof errors.JOSEError) return null
    throw error
  }
}

export const readAccessToken = (token) => readToken(token, ISSUER)
export const readCodeToken = (token) => readToken(token, CODE_ISSUER)

export function createRandomToken() {
  return randomBytes(32).toString('base64url')
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('base64url')
}
