import { z } from 'zod'
import { travelTypeSchema } from './tripSchemas.js'

// Only the fields that are sent get changed
export const profileUpdateSchema = z
  .strictObject({
    name: z.string().trim().min(1, 'Enter your name.').max(40),
    homeCity: z.string().trim().max(60),
    about: z.string().trim().max(200),
    travelType: travelTypeSchema,
    timeFormat: z.enum(['12h', '24h']),
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Nothing to change.')

export const savedPlaceParamsSchema = z.object({
  placeId: z.string().regex(/^[a-z0-9-]{1,40}$/, 'This place is not valid.'),
})
