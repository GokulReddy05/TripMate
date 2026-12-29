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
    // Ids of saved destinations
    favorites: z.array(z.string().regex(/^[a-z0-9-]{1,40}$/)).max(200),
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Nothing to change.')
