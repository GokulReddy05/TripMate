import { hashPassword, isPasswordCorrect } from '../lib/passwords.js'
import { prisma } from '../lib/prisma.js'
import { HttpError } from '../middleware/errors.js'
import { countOtherSessions, endOtherSessions } from './sessionService.js'
import { startTwoFactor } from './twoFactorService.js'

// Asks for the password again, so that someone at an open computer can't take
// over the account. Accounts that only use Google have none.
async function checkPassword(userId, password, field) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    omit: { password: false },
  })

  if (user.password && !(await isPasswordCorrect(password, user.password))) {
    const message = 'This is not your current password.'
    throw new HttpError(403, 'wrong_password', message, [{ field, message }])
  }

  return user
}

export async function getSecurity(userId, refreshToken) {
  const [user, otherSessions] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        password: true,
        googleId: true,
        twoFactor: {
          select: {
            confirmedAt: true,
            _count: { select: { recoveryCodes: true } },
          },
        },
      },
    }),
    countOtherSessions(userId, refreshToken),
  ])
  const isTwoFactorOn = Boolean(user.twoFactor?.confirmedAt)

  return {
    hasPassword: Boolean(user.password),
    hasGoogle: Boolean(user.googleId),
    isTwoFactorOn,
    recoveryCodesLeft: isTwoFactorOn ? user.twoFactor._count.recoveryCodes : 0,
    otherSessions,
  }
}

// Other devices have to log in again with the new password
export async function changePassword(userId, passwords, refreshToken) {
  await checkPassword(userId, passwords.currentPassword, 'currentPassword')
  await prisma.user.update({
    where: { id: userId },
    data: { password: await hashPassword(passwords.newPassword) },
  })
  await endOtherSessions(userId, refreshToken)
}

export async function setUpTwoFactor(userId, password) {
  return startTwoFactor(await checkPassword(userId, password, 'password'))
}
