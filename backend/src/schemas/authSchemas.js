import { z } from 'zod'

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email('Enter a valid email address.'))

export const signupSchema = z.strictObject({
  name: z.string().trim().min(1, 'Enter your name.').max(40),
  email,
  password: z
    .string()
    .min(8, 'Use at least 8 characters.')
    // bcrypt ignores everything after 72 bytes
    .refine(
      (password) => Buffer.byteLength(password) <= 72,
      'Use a shorter password.'
    ),
})

export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1, 'Enter your password.').max(200),
})
