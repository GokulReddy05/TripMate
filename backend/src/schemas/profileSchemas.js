import { z } from 'zod'
import { currencies } from '../lib/currency.js'
import { travelTypeSchema } from './tripSchemas.js'

function isTimeZone(timeZone) {
  try {
    return Boolean(new Intl.DateTimeFormat('en', { timeZone }))
  } catch {
    return false
  }
}

// Empty means not set
const passportSchema = z
  .string()
  .max(30)
  .transform((number) => number.replace(/[\s-]/g, '').toUpperCase())
  .pipe(
    z
      .string()
      .regex(
        /^([A-Z0-9]{5,15})?$/,
        'A passport number has 5 to 15 letters and digits.'
      )
  )

// Only the fields that are sent get changed
export const profileUpdateSchema = z
  .strictObject({
    name: z.string().trim().min(1, 'Enter your name.').max(40),
    homeCity: z.string().trim().max(60),
    about: z.string().trim().max(200),
    travelType: travelTypeSchema,
    timeFormat: z.enum(['12h', '24h']),
    nationality: z.string().regex(/^([A-Z]{2})?$/, 'Choose a country.'),
    gender: z.enum(['', 'Female', 'Male', 'Non-binary', 'Other']),
    passportNumber: passportSchema,
    currency: z.enum(['', ...currencies]),
    timeZone: z
      .string()
      .max(64)
      .refine((zone) => zone === '' || isTimeZone(zone), 'Choose a time zone.'),
    notifyTrips: z.boolean(),
    notifyDocuments: z.boolean(),
    notifyToDos: z.boolean(),
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Nothing to change.')

export const savedPlaceParamsSchema = z.object({
  placeId: z.string().regex(/^[a-z0-9-]{1,40}$/, 'This place is not valid.'),
})
