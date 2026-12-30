import { z } from 'zod'
import { activitySchema, travelTypeSchema } from './tripSchemas.js'

// Longer trips are planned in parts, to keep each answer quick
const MAX_DAYS_AT_ONCE = 14

const clockSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)

export const itineraryRequestSchema = z.strictObject({
  destination: z.strictObject({
    name: z.string().trim().min(1, 'Choose a destination.').max(200),
    country: z.string().trim().max(100).default(''),
  }),
  travelType: travelTypeSchema,
  // What the user enjoys, in their own words
  wishes: z.string().trim().max(300).default(''),
  // The days to plan, with what the user already has on them
  days: z
    .array(
      z.strictObject({
        date: z.iso.date(),
        activities: z
          .array(activitySchema.omit({ notes: true }))
          .max(50),
      })
    )
    .min(1, 'Choose at least one day.')
    .max(MAX_DAYS_AT_ONCE, `The AI can plan ${MAX_DAYS_AT_ONCE} days at a time.`),
  // Titles on the other days, so nothing is suggested twice
  alreadyPlanned: z.array(z.string().trim().max(120)).max(500).default([]),
  // Only fill this part of the day
  freeTime: z.strictObject({ from: clockSchema, to: clockSchema }).optional(),
})

export const messageSchema = z.strictObject({
  text: z.string().trim().min(1, 'Type a question.').max(1000),
  // Only for guessing which currency the user pays in, e.g. Asia/Kolkata
  timeZone: z.string().max(64).default(''),
})
