import { z } from 'zod'
import { findPlace } from '../lib/photon.js'
import { HttpError } from '../middleware/errors.js'
import { noteKindSchema, noteTextSchema } from '../schemas/noteSchemas.js'
import {
  activitySchema,
  checklistSchema,
  newTripSchema,
  travelTypeSchema,
} from '../schemas/tripSchemas.js'
import { saveItinerary } from './itineraryService.js'
import { addNotes } from './noteService.js'
import { addTrip, changeTrip } from './tripService.js'

const MAX_CHANGES = 50
// The AI must fill in every field, so these mean "leave it as it is"
const UNCHANGED = 'unchanged'
const { category, title, time, notes } = activitySchema.shape

// No maxItems here: Gemini refuses a long limit on a list this detailed
const activityChangesSchema = {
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

function toObjectSchema(properties) {
  return {
    type: 'object',
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  }
}

const text = { type: 'string' }

// What the AI may ask for. The app makes the changes, never the AI.
export const changeRequestSchema = toObjectSchema({
  tripId: text,
  changes: activityChangesSchema,
  dates: toObjectSchema({
    startDate: { type: 'string', description: 'YYYY-MM-DD, or empty' },
    endDate: { type: 'string', description: 'YYYY-MM-DD, or empty' },
    movePlan: { type: 'boolean' },
  }),
  checklist: {
    type: 'array',
    items: toObjectSchema({
      action: { type: 'string', enum: ['add', 'remove', 'check', 'uncheck'] },
      label: text,
    }),
  },
  notes: {
    type: 'array',
    items: toObjectSchema({
      kind: { type: 'string', enum: noteKindSchema.options },
      text,
      isYourIdea: {
        type: 'boolean',
        description: 'False when the user told you what to write',
      },
    }),
  },
  newTrip: toObjectSchema({
    journeyName: text,
    place: { type: 'string', description: 'A town, region or island' },
    country: { type: 'string', description: 'In English' },
    travelType: {
      type: 'string',
      enum: [...travelTypeSchema.options, 'none'],
      description: 'none when no trip is created',
    },
    wantsPlan: {
      type: 'boolean',
      description: 'True when the user asked for a plan or itinerary too',
    },
  }),
})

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

const requestSchema = z.object({
  tripId: z.string(),
  changes: z.array(changeSchema).max(MAX_CHANGES).default([]),
  dates: z
    .object({
      startDate: emptyOr(z.iso.date()),
      endDate: emptyOr(z.iso.date()),
      movePlan: z.boolean(),
    })
    .default({ startDate: '', endDate: '', movePlan: false }),
  checklist: z
    .array(
      z.object({
        action: z.enum(['add', 'remove', 'check', 'uncheck']),
        label: z.string().trim().min(1),
      })
    )
    .default([]),
  notes: z
    .array(
      z.object({
        kind: noteKindSchema,
        text: noteTextSchema,
        isYourIdea: z.boolean(),
      })
    )
    .max(20)
    .default([]),
})

const NEW_TRIP = 'new'

export function hasRequest({ tripId, changes, dates, checklist, notes }) {
  return Boolean(
    tripId === NEW_TRIP ||
      changes?.length ||
      checklist?.length ||
      notes?.length ||
      dates?.startDate ||
      dates?.endDate
  )
}

// Some models create the trip but forget the plan the user asked for
export function isPlanMissing({ tripId, newTrip, changes }) {
  return tripId === NEW_TRIP && newTrip?.wantsPlan && !changes?.length
}

function refuse(code, message) {
  return new HttpError(422, code, message)
}

function notUnderstood() {
  return refuse(
    'change_not_clear',
    'Please ask again, and name the trip, the activity and the day.'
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

const toDates = ({ startDate, endDate }) => ({ startDate, endDate })

const toRange = ({ startDate, endDate }) =>
  `${toMoment({ date: startDate })} to ${toMoment({ date: endDate })}`

// The new checklist, and what to tell the user about it
function changeChecklist(checklist, requests) {
  const items = checklist.map(({ label, isDone }) => ({ label, isDone }))
  const summary = requests.map(({ action, label }) => {
    const isSame = (item) => item.label.toLowerCase() === label.toLowerCase()
    const index = items.findIndex(isSame)

    if (action === 'add') {
      if (index >= 0) return `Checklist: ${items[index].label} was already there`

      items.push({ label, isDone: false })
      return `Checklist: added ${label}`
    }

    if (index < 0) {
      throw refuse('item_not_found', `"${label}" is not on this checklist.`)
    }

    const item = items[index]

    if (action === 'remove') {
      items.splice(index, 1)
      return `Checklist: removed ${item.label}`
    }

    item.isDone = action === 'check'
    return `Checklist: ${item.label} is ${item.isDone ? 'done' : 'not done'}`
  })
  const parsed = checklistSchema.safeParse({ items })

  if (!parsed.success) {
    throw refuse('bad_checklist', parsed.error.issues[0].message)
  }

  return { items: parsed.data.items, summary }
}

function checkTrip(trip) {
  const parsed = newTripSchema.safeParse(trip)

  if (!parsed.success) {
    throw refuse('bad_trip', parsed.error.issues[0].message)
  }

  return parsed.data
}

// A new trip is only made for a place that is on the map
async function prepareNewTrip({ newTrip, dates }) {
  const place = newTrip?.place?.trim()

  if (!place || !dates.startDate || !dates.endDate) {
    throw refuse('trip_incomplete', 'A new trip needs a place and both dates.')
  }

  const destination = await findPlace(place, newTrip.country?.trim() ?? '')

  if (!destination) {
    throw refuse('place_not_found', `I couldn't find ${place} on the map.`)
  }

  return checkTrip({
    journeyName: newTrip.journeyName?.trim() || `${place} Trip`,
    travelType: travelTypeSchema.safeParse(newTrip.travelType).data ?? 'Solo',
    destination,
    startDate: dates.startDate,
    endDate: dates.endDate,
  })
}

// Checks what the AI asked for, before anything is saved. The maps turn the
// short ids the AI saw into real ones.
export async function prepareRequest(answer, { tripIds, activityIds }) {
  const parsed = requestSchema.safeParse(answer)

  if (!parsed.success) throw notUnderstood()

  const { changes, dates, checklist, notes } = parsed.data
  const isNew = answer.tripId === NEW_TRIP
  const tripId = tripIds.get(answer.tripId)

  if (!isNew && !tripId) throw notUnderstood()

  return {
    tripId,
    newTrip: isNew
      ? await prepareNewTrip({ newTrip: answer.newTrip, dates })
      : null,
    // A new trip already has its dates
    dates: isNew ? { startDate: '', endDate: '', movePlan: false } : dates,
    checklist,
    notes,
    changes: changes.map((change) => {
      if (change.action === 'add') return change

      const activityId = activityIds.get(change.activityId)

      if (!activityId) throw notUnderstood()

      return change.action === 'remove'
        ? { action: 'remove', activityId }
        : { action: 'update', activityId, fields: toFields(change) }
    }),
  }
}

// Ideas from the AI are stored like its other itineraries, so they get the
// same label
async function saveIdeas(tx, userId, trip, changes, model) {
  const ideas = changes.filter((change) => change.isYourIdea)

  if (ideas.length === 0) return null

  const days = [...new Set(ideas.map(({ date }) => date))].map((date) => ({
    date,
    activities: ideas
      .filter((idea) => idea.date === date)
      .map(({ category, title, time, notes }) => ({
        category,
        title,
        time,
        notes,
      })),
  }))
  const { id } = await saveItinerary(
    tx,
    userId,
    { ...trip, wishes: '' },
    days,
    model
  )

  return id
}

// A moved trip keeps its length, whatever end date the AI worked out
function getNewDates(current, { startDate, endDate, movePlan }) {
  if (!movePlan || !startDate) {
    return {
      startDate: startDate || current.startDate,
      endDate: endDate || current.endDate,
      movePlan: false,
    }
  }

  const length = Date.parse(current.endDate) - Date.parse(current.startDate)

  return {
    startDate,
    endDate: new Date(Date.parse(startDate) + length).toISOString().slice(0, 10),
    movePlan: true,
  }
}

// Saves a prepared request: all of it, or nothing
export async function applyRequest(tx, userId, request, model) {
  const created = request.newTrip
    ? await addTrip(tx, userId, request.newTrip)
    : null
  const summary = []

  const { before, trip, changes } = await changeTrip(
    tx,
    userId,
    created?.id ?? request.tripId,
    async (current) => {
      const dates = getNewDates(current, request.dates)

      if (created) {
        const { name, country } = current.destination
        const place = [name, country].filter(Boolean).join(', ')
        summary.push(`New trip to ${place}, ${toRange(current)}`)
      } else if (toRange(dates) !== toRange(current)) {
        const { journeyName, travelType, destination } = current
        checkTrip({ journeyName, travelType, destination, ...toDates(dates) })
        summary.push(`Dates: ${toRange(current)} is now ${toRange(dates)}`)
      }

      const checklist =
        request.checklist.length > 0
          ? changeChecklist(current.checklist, request.checklist)
          : null
      const aiItineraryId = await saveIdeas(
        tx,
        userId,
        current,
        request.changes,
        model
      )

      if (checklist) summary.push(...checklist.summary)

      return {
        dates,
        checklist: checklist?.items ?? null,
        activities: request.changes.map((change) =>
          change.action === 'add'
            ? {
                action: 'add',
                date: change.date,
                activity: {
                  category: change.category,
                  title: change.title,
                  time: change.time,
                  notes: change.notes,
                  aiItineraryId: change.isYourIdea ? aiItineraryId : null,
                },
              }
            : change
        ),
      }
    }
  )

  const notes =
    request.notes.length > 0
      ? await addNotes(
          tx,
          userId,
          trip.id,
          request.notes.map(({ kind, text, isYourIdea }) => ({
            kind,
            text,
            isFromAi: isYourIdea,
          }))
        )
      : []

  return {
    kind: created ? 'created' : 'updated',
    before: created ? null : before,
    trip,
    // Needed to undo them
    noteIds: notes.map(({ id }) => id),
    summary: [
      ...summary,
      ...changes.map(describeChange),
      ...notes.map(
        ({ kind, text }) => `${kind === 'take' ? 'To take' : 'To do'}: ${text}`
      ),
    ],
  }
}
