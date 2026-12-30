import { hashPassword, isPasswordCorrect } from '../lib/passwords.js'
import { prisma } from '../lib/prisma.js'
import { createCodeToken } from '../lib/tokens.js'
import { HttpError } from '../middleware/errors.js'
import { startSession } from './sessionService.js'
import { isTwoFactorOn, useCode, wrongCode } from './twoFactorService.js'

const MAX_NAME_LENGTH = 40

// What the app may know about the logged-in user
function toAccount({ id, name, email }) {
  return { id, name, email }
}

async function logInAs(user) {
  return { user: toAccount(user), session: await startSession(user.id) }
}

// With two-factor authentication there is no login yet, only a token for
// entering the code
async function takeFirstStep(user) {
  return (await isTwoFactorOn(user.id))
    ? { codeToken: await createCodeToken(user.id) }
    : logInAs(user)
}

// Returns null if the account no longer exists
export async function getAccount(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } })

  return user && toAccount(user)
}

export async function signUp({ name, email, password }) {
  const passwordHash = await hashPassword(password)

  try {
    const user = await prisma.user.create({
      data: { name, email, password: passwordHash },
    })

    return await logInAs(user)
  } catch (error) {
    // The database refused a second account with this email
    if (error.code === 'P2002') {
      throw new HttpError(
        409,
        'email_taken',
        'An account with this email already exists. Log in instead.'
      )
    }

    throw error
  }
}

export async function logIn({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
    omit: { password: false },
  })

  if (!(await isPasswordCorrect(password, user?.password))) {
    throw new HttpError(401, 'wrong_login', 'Wrong email or password.')
  }

  return takeFirstStep(user)
}

// The second step, for a user who has already taken the first one
export async function logInWithCode(userId, code) {
  const user = await prisma.user.findUnique({ where: { id: userId } })

  if (!user || !(await useCode(userId, code))) throw wrongCode(401)

  return logInAs(user)
}

// Adds Google login to an account that has the same email
async function linkGoogle(user, { googleId, avatarUrl }) {
  const data = { googleId, avatarUrl: user.avatarUrl ?? avatarUrl }

  if (!user.emailVerifiedAt) {
    // Anyone could have signed up with this email. Google has now proved who
    // owns it, so remove the old password and two-factor app, and log out
    // other devices.
    data.emailVerifiedAt = new Date()
    data.password = null
    data.sessions = { deleteMany: {} }
    await prisma.twoFactor.deleteMany({ where: { userId: user.id } })
  }

  return prisma.user.update({ where: { id: user.id }, data })
}

export async function logInWithGoogle({
  googleId,
  email,
  name,
  avatarUrl,
}) {
  let user = await prisma.user.findUnique({ where: { googleId } })

  if (!user) {
    const sameEmail = await prisma.user.findUnique({ where: { email } })

    if (sameEmail?.googleId) {
      throw new Error('This email belongs to a different Google account')
    }

    user = sameEmail
      ? await linkGoogle(sameEmail, { googleId, avatarUrl })
      : await prisma.user.create({
          data: {
            name: (name?.trim() || email.split('@')[0]).slice(
              0,
              MAX_NAME_LENGTH
            ),
            email,
            googleId,
            avatarUrl,
            emailVerifiedAt: new Date(),
          },
        })
  }

  return takeFirstStep(user)
}
