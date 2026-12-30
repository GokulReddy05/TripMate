import { z } from 'zod'

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email('Enter a valid email address.'))

const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters.')
  // bcrypt ignores everything after 72 bytes
  .refine(
    (password) => Buffer.byteLength(password) <= 72,
    'Use a shorter password.'
  )

export const signupSchema = z.strictObject({
  name: z.string().trim().min(1, 'Enter your name.').max(40),
  email,
  password: newPassword,
})

export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1, 'Enter your password.').max(200),
})

// Empty for accounts that only use Google
const currentPassword = z.string().max(200).default('')

export const newPasswordSchema = z.strictObject({
  currentPassword,
  newPassword,
})

export const confirmPasswordSchema = z.strictObject({
  password: currentPassword,
})

// 123456 from the app, or a recovery code like ABCDE-FGHIJ
export const codeSchema = z.strictObject({
  code: z
    .string()
    .max(20)
    .transform((code) => code.replace(/[\s-]/g, '').toUpperCase())
    .pipe(
      z
        .string()
        .regex(/^(\d{6}|[A-Z2-7]{10})$/, 'Enter the 6 digits from your app.')
    ),
})
