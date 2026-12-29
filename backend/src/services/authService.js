import { hashPassword, isPasswordCorrect } from '../lib/passwords.js'
import { prisma } from '../lib/prisma.js'
import { HttpError } from '../middleware/errors.js'
import { startSession } from './sessionService.js'

const MAX_NAME_LENGTH = 40

// What the app may know about the logged-in user
function toAccount({ id, name, email }) {
  return { id, name, email }
}

async function logInAs(user) {
  return { user: toAccount(user), session: await startSession(user.id) }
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

  return logInAs(user)
}

// Adds Google login to an account that has the same email
async function linkGoogle(user, { googleId, avatarUrl }) {
  const data = { googleId, avatarUrl: user.avatarUrl ?? avatarUrl }

  if (!user.emailVerifiedAt) {
    // Anyone could have signed up with this email. Google has now proved who
    // owns it, so remove the old password and log out other devices.
    data.emailVerifiedAt = new Date()
    data.password = null
    data.sessions = { deleteMany: {} }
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

  return logInAs(user)
}
