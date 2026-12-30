import { ipKeyGenerator, rateLimit } from 'express-rate-limit'
import { HttpError } from './errors.js'

const FIFTEEN_MINUTES = 15 * 60 * 1000

// Every limit in the app is set here
const limits = {
  api: 300,
  failedLogins: 5,
  wrongSecrets: 5,
  signups: 10,
  ai: 10,
  chatMessages: 30,
  uploads: 30,
  photos: 120,
}

function createLimiter({ limit, message, ...options }) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res, next) => {
      next(new HttpError(429, 'too_many_requests', message))
    },
    ...options,
  })
}

// All API requests, counted per IP address
export const apiLimiter = createLimiter({
  limit: limits.api,
  message: 'Too many requests. Please try again in a few minutes.',
})

// Counted per IP address, to stop one person making many accounts
export const signupLimiter = createLimiter({
  limit: limits.signups,
  message: 'Too many signups. Please try again in 15 minutes.',
})

// Wrong passwords only, counted per IP address and email.
// Runs after validation, so the email is always present and in lowercase.
export const loginLimiter = createLimiter({
  limit: limits.failedLogins,
  message: 'Too many failed logins. Please try again in 15 minutes.',
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${req.body.email}`,
  skipSuccessfulRequests: true,
  requestWasSuccessful: (req, res) => res.statusCode !== 401,
})

// Wrong two-factor codes, and wrong passwords in the settings. Counted per
// user, from any address. Runs after the login check.
export const secretLimiter = createLimiter({
  limit: limits.wrongSecrets,
  message: 'Too many wrong tries. Please try again in 15 minutes.',
  keyGenerator: (req) => req.user.id,
  skipSuccessfulRequests: true,
  requestWasSuccessful: (req, res) => ![401, 403].includes(res.statusCode),
})

// Counted per user, so one person can't use up the free AI limit.
// Runs after the login check.
export const aiLimiter = createLimiter({
  limit: limits.ai,
  message: "You've used the AI a lot. Please try again in 15 minutes.",
  keyGenerator: (req) => req.user.id,
})

// Counted per user. Runs before the file is read.
export const uploadLimiter = createLimiter({
  limit: limits.uploads,
  message: "You've uploaded a lot. Please try again in 15 minutes.",
  keyGenerator: (req) => req.user.id,
})

// Photos are small and come many at a time
export const photoLimiter = createLimiter({
  limit: limits.photos,
  message: "You've added a lot of photos. Please try again in 15 minutes.",
  keyGenerator: (req) => req.user.id,
})

// Chat answers are short, so they have a higher limit of their own
export const chatLimiter = createLimiter({
  limit: limits.chatMessages,
  message: "You've asked a lot. Please try again in 15 minutes.",
  keyGenerator: (req) => req.user.id,
})
