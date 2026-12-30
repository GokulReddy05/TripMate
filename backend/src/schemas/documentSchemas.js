import { z } from 'zod'

// Same types as frontend/src/data/documentTypes.js
const documentTypeSchema = z.enum([
  'passport',
  'visa',
  'ticket',
  'hotel',
  'insurance',
  'other',
])
const typesForEveryTrip = ['passport', 'visa']

// The text fields of an upload. The file itself is checked in readUpload.
export const newDocumentSchema = z
  .strictObject({
    type: documentTypeSchema,
    name: z
      .string()
      .trim()
      .min(1, 'Name this document.')
      .max(100, 'A name can have up to 100 characters.'),
    tripId: z.uuid('Choose a trip.').nullable().default(null),
    expiresOn: z.iso.date('Choose a valid date.').nullable().default(null),
  })
  .superRefine(({ type, tripId }, context) => {
    const isForEveryTrip = typesForEveryTrip.includes(type)

    if (isForEveryTrip !== (tripId === null)) {
      context.addIssue({
        code: 'custom',
        path: ['tripId'],
        message: isForEveryTrip
          ? 'Passports and visas are saved for every trip.'
          : 'Choose a trip.',
      })
    }
  })

export const documentParamsSchema = z.object({
  documentId: z.uuid('This document link is not valid.'),
})
