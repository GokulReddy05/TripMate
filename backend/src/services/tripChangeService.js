import { z } from 'zod'
import { HttpError } from '../middleware/errors.js'
import { activitySchema } from '../schemas/tripSchemas.js'
import { saveItinerary } from './itineraryService.js'
import { changeActivities } from './tripService.js'

const MAX_CHANGES = 50
// The AI must fill in every field, so these mean "leave it as it is"
const UNCHANGED = 'unchanged'
const { category, title, time, notes } = activitySchema.shape

// What the AI may ask for. The app makes the changes, never the AI.
// No maxItems here: Gemini refuses a long limit on a list this detailed.
export const changesAnswerSchema = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      action: { type: 'string', enum: ['add', 'update', 'remove'] },
      activityId: {
        type: 'string',
        description: 'The id of the activity, such as "a4". Empty for add.',
      },
      date: {
        type: 'string',
        description: 'YYYY-MM-DD. For update, empty keeps the day.',
      },
      time: {
        type: 'string',
        description: '24-hour HH:MM. For update, empty keeps the time.',
      },
      category: { type: 'string', enum: [...category.options, UNCHANGED] },
      title: {
        type: 'string',
        description: 'Short name. For update, empty keeps the title.',
      },
      notes: {
        type: 'string',
        description: 'One short practical sentence, only for add.',
      },
      isYourIdea: {
        type: 'boolean',
        description: 'True for add when you chose the place, not the user.',
      },
    },
    required: [
      'action',
      'activityId',
      'date',
      'time',
      'category',
      'title',
      'notes',
      'isYourIdea',
    ],
    additionalProperties: false,
  },
}

const emptyOr = (schema) => z.literal('').or(schema)

const changeSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('add'),
    date: z.iso.date(),
    time,
    category,
    title,
    notes,
    isYourIdea: z.boolean(),
  }),
  z.object({
    action: z.literal('update'),
    activityId: z.string(),
    date: emptyOr(z.iso.date()),
    time,
    category: z.literal(UNCHANGED).or(category),
    title: emptyOr(title),
  }),
  z.object({ action: z.literal('remove'), activityId: z.string() }),
])

function notUnderstood() {
  return new HttpError(
    422,
    'change_not_clear',
    'Please ask again, and name the activity and the day.'
  )
}

// Only the fields the AI wants to change
function toFields({ date, time, category, title }) {
  return Object.fromEntries(
    Object.entries({ date, time, category, title }).filter(
      ([, value]) => value && value !== UNCHANGED
    )
  )
}

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

function toMoment({ date, time }) {
  const day = dayFormat.format(new Date(`${date}T00:00:00Z`))

  return time ? `${day} at ${time}` : day
}

function describeChange({ action, before, after }) {
  if (action === 'add') return `Added ${after.title}, ${toMoment(after)}`
  if (action === 'remove') return `Removed ${before.title}, ${toMoment(before)}`

  const parts = []

  if (toMoment(before) !== toMoment(after)) {
    parts.push(`moved from ${toMoment(before)} to ${toMoment(after)}`)
  }
  if (before.title !== after.title) parts.push(`renamed to ${after.title}`)
  if (before.category !== after.category) {
    parts.push(`category is now ${after.category}`)
  }

  return `${before.title}: ${parts.join(', ') || 'already as you asked'}`
}

// Checks and saves the changes the AI asked for: all of them, or none.
// activityIds turns the short ids the AI saw into real ones.
export async function applyChanges(tx, userId, tripId, answer) {
  const { activityIds, model } = answer
  const parsed = z
    .array(changeSchema)
    .min(1)
    .max(MAX_CHANGES)
    .safeParse(answer.changes)

  if (!tripId || !parsed.success) throw notUnderstood()

  const changes = parsed.data.map((change) => {
    if (change.action === 'add') return change

    const activityId = activityIds.get(change.activityId)

    if (!activityId) throw notUnderstood()

    return change.action === 'remove'
      ? { action: 'remove', activityId }
      : { action: 'update', activityId, fields: toFields(change) }
  })
  const ideas = changes.filter((change) => change.isYourIdea)

  const result = await changeActivities(
    tx,
    userId,
    tripId,
    // Ideas from the AI are stored like its other itineraries, so they get
    // the same label
    async (trip) => {
      const itinerary =
        ideas.length > 0
          ? await saveItinerary(
              tx,
              userId,
              { ...trip, wishes: '' },
              [...new Set(ideas.map(({ date }) => date))].map((date) => ({
                date,
                activities: ideas
                  .filter((idea) => idea.date === date)
                  .map(({ category, title, time, notes }) => ({
                    category,
                    title,
                    time,
                    notes,
                  })),
              })),
              model
            )
          : null

      return changes.map((change) =>
        change.action === 'add'
          ? {
              action: 'add',
              date: change.date,
              activity: {
                category: change.category,
                title: change.title,
                time: change.time,
                notes: change.notes,
                aiItineraryId: change.isYourIdea ? itinerary.id : null,
              },
            }
          : change
      )
    }
  )

  return {
    before: result.before,
    trip: result.trip,
    summary: result.changes.map(describeChange),
  }
}
