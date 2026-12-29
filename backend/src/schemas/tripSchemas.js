import { z } from 'zod'

const MAX_TRIP_DAYS = 90
const MS_PER_DAY = 24 * 60 * 60 * 1000

// Same choices as frontend/src/data/travelTypes.js and activityCategories.js
export const travelTypeSchema = z.enum(['Solo', 'Couple', 'Friends', 'Family'])
const categorySchema = z.enum([
  'Activity',
  'Cafe',
  'Food',
  'Shopping',
  'Transport',
  'Other',
])

export const MAX_ACTIVITIES_PER_DAY = 50

export const activitySchema = z.strictObject({
  category: categorySchema,
  title: z.string().trim().min(1, 'Enter a title.').max(120),
  time: z
    .string()
    .regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/, 'Use a time like 09:30.')
    .default(''),
  notes: z.string().trim().max(1000).default(''),
})

// An activity in a trip also remembers which AI answer it came from, if any
const tripActivitySchema = activitySchema.extend({
  aiItineraryId: z.uuid().nullable().default(null),
})

const daySchema = z.strictObject({
  date: z.iso.date(),
  activities: z.array(tripActivitySchema).max(MAX_ACTIVITIES_PER_DAY),
})

export const tripSchema = z
  .strictObject({
    journeyName: z.string().trim().min(1, 'Name your journey.').max(100),
    travelType: travelTypeSchema,
    destination: z.strictObject({
      name: z.string().trim().min(1, 'Choose a destination.').max(200),
      country: z.string().trim().max(100).default(''),
      longitude: z.number().min(-180).max(180).nullable().default(null),
      latitude: z.number().min(-90).max(90).nullable().default(null),
    }),
    startDate: z.iso.date(),
    endDate: z.iso.date(),
    // A web image, or one that is part of the app
    cover: z
      .string()
      .max(500)
      .regex(/^(https:\/\/|\/(?!\/))/, 'Choose a valid cover image.')
      .nullable()
      .default(null),
    days: z.array(daySchema).max(MAX_TRIP_DAYS).default([]),
  })
  .superRefine((trip, context) => {
    const addIssue = (path, message) =>
      context.addIssue({ code: 'custom', path, message })
    const tripDays =
      (Date.parse(trip.endDate) - Date.parse(trip.startDate)) / MS_PER_DAY + 1

    if (tripDays < 1) {
      addIssue(['endDate'], 'The end date must be on or after the start date.')
      return
    }

    if (tripDays > MAX_TRIP_DAYS) {
      addIssue(['endDate'], `Trips can be up to ${MAX_TRIP_DAYS} days long.`)
    }

    const usedDates = new Set()

    trip.days.forEach(({ date }, index) => {
      if (date < trip.startDate || date > trip.endDate) {
        addIssue(['days', index, 'date'], 'This day is outside the trip dates.')
      }

      if (usedDates.has(date)) {
        addIssue(['days', index, 'date'], 'This day is listed twice.')
      }

      usedDates.add(date)
    })
  })

const checklistItemsSchema = z
  .array(
    z.strictObject({
      label: z.string().trim().min(1, 'Enter an item.').max(60),
      isDone: z.boolean(),
    })
  )
  .max(50, 'A checklist can have up to 50 items.')

export const checklistSchema = z.strictObject({ items: checklistItemsSchema })

// A new trip can bring its own checklist, or start with the usual one
export const newTripSchema = tripSchema.safeExtend({
  checklist: checklistItemsSchema.optional(),
})

export const tripParamsSchema = z.object({
  tripId: z.uuid('This trip link is not valid.'),
})
