import { z } from 'zod'
import { tripParamsSchema } from './tripSchemas.js'

// Same types as frontend/src/data/documentTypes.js
const documentTypeSchema = z.enum([
  'passport',
  'visa',
  'ticket',
  'hotel',
  'insurance',
  'other',
])

// The text fields of an upload. The file itself is checked in readUpload.
export const newDocumentSchema = z.strictObject({
  type: documentTypeSchema,
  name: z
    .string()
    .trim()
    .min(1, 'Name this document.')
    .max(100, 'A name can have up to 100 characters.'),
  expiresOn: z.iso.date('Choose a valid date.').nullable().default(null),
})

export const documentParamsSchema = tripParamsSchema.extend({
  documentId: z.uuid('This document link is not valid.'),
})
