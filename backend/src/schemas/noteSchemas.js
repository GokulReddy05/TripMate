import { z } from 'zod'
import { tripParamsSchema } from './tripSchemas.js'

export const noteKindSchema = z.enum(['todo', 'take'])
export const noteTextSchema = z
  .string()
  .trim()
  .min(1, 'Write a note.')
  .max(300, 'A note can have up to 300 characters.')

export const newNotesSchema = z.strictObject({
  notes: z
    .array(
      z.strictObject({
        kind: noteKindSchema,
        text: noteTextSchema,
        isFromAi: z.boolean().default(false),
      })
    )
    .min(1, 'Write a note.')
    .max(20, 'Add up to 20 notes at a time.'),
})

export const noteDoneSchema = z.strictObject({ isDone: z.boolean() })

export const noteParamsSchema = tripParamsSchema.extend({
  noteId: z.uuid('This note link is not valid.'),
})
