import { decrypt, encrypt } from '../lib/encryption.js'
import { prisma } from '../lib/prisma.js'
import { hashToken } from '../lib/tokens.js'
import { createBase32, createTotpUrl, findStep } from '../lib/totp.js'
import { HttpError } from '../middleware/errors.js'

const SECRET_LENGTH = 32
const RECOVERY_CODES = 8
const RECOVERY_CODE_LENGTH = 10

const getContext = (userId) => `two-factor:${userId}`

export function wrongCode(status) {
  return new HttpError(
    status,
    'wrong_code',
    'This code is not right. Use the newest one from your app.'
  )
}

export async function isTwoFactorOn(userId) {
  return (
    (await prisma.twoFactor.count({
      where: { userId, confirmedAt: { not: null } },
    })) > 0
  )
}

// Makes a new secret, which does nothing until a first code is confirmed
export async function startTwoFactor({ id: userId, email }) {
  if (await isTwoFactorOn(userId)) {
    throw new HttpError(
      409,
      'two_factor_on',
      'Two-factor authentication is already on.'
    )
  }

  const secret = createBase32(SECRET_LENGTH)
  const data = { secret: encrypt(secret, getContext(userId)), lastStep: 0 }

  await prisma.twoFactor.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  })

  return { secret, url: createTotpUrl(secret, email) }
}

// Accepts a code from the app once. Two requests at the same time can't both
// use it, because only one of them can raise lastStep.
async function useAppCode(userId, code, changes = {}) {
  const row = await prisma.twoFactor.findUnique({ where: { userId } })
  const step = row && findStep(decrypt(row.secret, getContext(userId)), code)
  if (!step) return false

  const { count } = await prisma.twoFactor.updateMany({
    where: { userId, secret: row.secret, lastStep: { lt: step } },
    data: { ...changes, lastStep: step },
  })

  return count === 1
}

// Turns it on. Returns the recovery codes, which can't be shown again.
export async function confirmTwoFactor(userId, code) {
  if (await isTwoFactorOn(userId)) {
    throw new HttpError(
      409,
      'two_factor_on',
      'Two-factor authentication is already on.'
    )
  }

  const codes = Array.from({ length: RECOVERY_CODES }, () =>
    createBase32(RECOVERY_CODE_LENGTH)
  )

  if (!(await useAppCode(userId, code))) throw wrongCode(403)

  await prisma.$transaction([
    prisma.recoveryCode.deleteMany({ where: { userId } }),
    prisma.recoveryCode.createMany({
      data: codes.map((item) => ({ userId, codeHash: hashToken(item) })),
    }),
    prisma.twoFactor.update({
      where: { userId },
      data: { confirmedAt: new Date() },
    }),
  ])

  return codes.map((item) => `${item.slice(0, 5)}-${item.slice(5)}`)
}

// A code from the app, or a recovery code. Either works once.
export async function useCode(userId, code) {
  if (await useAppCode(userId, code)) return true

  const { count } = await prisma.recoveryCode.deleteMany({
    where: { userId, codeHash: hashToken(code) },
  })

  return count === 1
}

export async function stopTwoFactor(userId, code) {
  if (!(await isTwoFactorOn(userId))) return
  if (!(await useCode(userId, code))) throw wrongCode(403)

  // The recovery codes go with it
  await prisma.twoFactor.deleteMany({ where: { userId } })
}
