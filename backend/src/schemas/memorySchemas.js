import { z } from 'zod'

const captionSchema = z
  .string()
  .trim()
  .max(300, 'A caption can have up to 300 characters.')
const dateSchema = z.iso.date('Choose a valid date.')
const latitudeSchema = z.number().min(-90).max(90)
const longitudeSchema = z.number().min(-180).max(180)

// Form fields are always text. An empty one is not 0.
const fromText = (schema) =>
  z.string().trim().min(1).pipe(z.coerce.number()).pipe(schema)
const sizeSchema = fromText(z.number().int().min(1).max(10_000))

const hasWholePlace = ({ latitude, longitude }) =>
  (latitude === null) === (longitude === null)
const placeError = {
  path: ['latitude'],
  message: 'A place needs a latitude and a longitude.',
}

// The text fields of an upload. The photo itself is checked in readPhoto.
export const newMemorySchema = z
  .strictObject({
    tripId: z.uuid('Choose a trip.'),
    caption: captionSchema.default(''),
    takenOn: dateSchema,
    width: sizeSchema,
    height: sizeSchema,
    latitude: fromText(latitudeSchema).nullable().default(null),
    longitude: fromText(longitudeSchema).nullable().default(null),
  })
  .refine(hasWholePlace, placeError)

export const memorySchema = z
  .strictObject({
    caption: captionSchema,
    takenOn: dateSchema,
    latitude: latitudeSchema.nullable(),
    longitude: longitudeSchema.nullable(),
    isFavorite: z.boolean(),
  })
  .refine(hasWholePlace, placeError)

export const memoryParamsSchema = z.object({
  memoryId: z.uuid('This photo link is not valid.'),
})
