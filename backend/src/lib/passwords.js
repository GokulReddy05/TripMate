import bcrypt from 'bcryptjs'

const ROUNDS = 12

// Compared against when an email has no password, so that takes as long as a
// wrong password and doesn't reveal which emails have accounts
const unusedHash = bcrypt.hash('unused', ROUNDS)

export function hashPassword(password) {
  return bcrypt.hash(password, ROUNDS)
}

export async function isPasswordCorrect(password, hash) {
  const matches = await bcrypt.compare(password, hash ?? (await unusedHash))

  return Boolean(hash) && matches
}
