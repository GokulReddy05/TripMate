import { randomUUID } from 'node:crypto'
import { prisma } from '../lib/prisma.js'
import { HttpError } from '../middleware/errors.js'
import { MAX_ACTIVITIES_PER_DAY } from '../schemas/tripSchemas.js'
import { deleteDocuments } from './documentService.js'
import { deleteMemories } from './memoryService.js'

const MAX_TRIPS = 100
const FIRST_CHECKLIST = [
  'Passport',
  'Visa',
  'Flights',
  'Hotel',
  'Travel insurance',
  'Packing',
].map((label) => ({ label, isDone: false }))

const wholeTrip = {
  days: {
    orderBy: { date: 'asc' },
    include: { activities: { orderBy: { position: 'asc' } } },
  },
  checklist: { orderBy: { position: 'asc' } },
}

function tripNotFound() {
  return new HttpError(404, 'trip_not_found', "We couldn't find this trip.")
}

// Dates without a time are stored as midnight UTC
function toDate(text) {
  return new Date(`${text}T00:00:00Z`)
}

function toText(date) {
  return date.toISOString().slice(0, 10)
}

function toChecklist(items) {
  return items.map(({ id, label, isDone }) => ({ id, label, isDone }))
}

// The shape the app receives
function toTrip(trip) {
  return {
    id: trip.id,
    journeyName: trip.journeyName,
    travelType: trip.travelType,
    destination: {
      name: trip.placeName,
      country: trip.country,
      longitude: trip.longitude,
      latitude: trip.latitude,
    },
    startDate: toText(trip.startDate),
    endDate: toText(trip.endDate),
    cover: trip.cover,
    days: trip.days.map((day) => ({
      id: day.id,
      date: toText(day.date),
      activities: day.activities.map(
        ({ id, category, title, time, notes, aiItineraryId }) => ({
          id,
          category,
          title,
          time,
          notes,
          aiItineraryId,
        })
      ),
    })),
    checklist: toChecklist(trip.checklist),
    createdAt: trip.createdAt,
  }
}

// The columns of the trips table
function toColumns({ destination, startDate, endDate, ...trip }) {
  return {
    journeyName: trip.journeyName,
    travelType: trip.travelType,
    placeName: destination.name,
    country: destination.country,
    longitude: destination.longitude,
    latitude: destination.latitude,
    startDate: toDate(startDate),
    endDate: toDate(endDate),
    cover: trip.cover,
  }
}

// Two inserts and one lookup in total, however many days and activities there are
async function addDays(tx, userId, tripId, days) {
  const newDays = days.map((day) => ({ ...day, id: randomUUID() }))
  const aiIds = days
    .flatMap((day) => day.activities.map((activity) => activity.aiItineraryId))
    .filter(Boolean)
  // Only the user's own AI answers can be linked. Others count as no link.
  const found =
    aiIds.length > 0
      ? await tx.aiItinerary.findMany({
          where: { id: { in: [...new Set(aiIds)] }, userId },
          select: { id: true },
        })
      : []
  const ownAiIds = new Set(found.map(({ id }) => id))

  await tx.day.createMany({
    data: newDays.map(({ id, date }) => ({ id, tripId, date: toDate(date) })),
  })
  await tx.activity.createMany({
    data: newDays.flatMap((day) =>
      day.activities.map((activity, position) => ({
        ...activity,
        aiItineraryId: ownAiIds.has(activity.aiItineraryId)
          ? activity.aiItineraryId
          : null,
        dayId: day.id,
        position,
      }))
    ),
  })
}

function addChecklist(tx, tripId, items) {
  return tx.checklistItem.createMany({
    data: items.map((item, position) => ({ ...item, tripId, position })),
  })
}

// Locks a row until the transaction ends, so two changes can't mix
function lockUser(tx, userId) {
  return tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`
}

export async function lockTrip(tx, userId, tripId) {
  const rows = await tx.$queryRaw`
    SELECT id FROM trips
    WHERE id = ${tripId}::uuid AND user_id = ${userId}::uuid
    FOR UPDATE
  `

  if (rows.length === 0) throw tripNotFound()
}

export async function listTrips(userId) {
  const trips = await prisma.trip.findMany({
    where: { userId },
    orderBy: [{ startDate: 'asc' }, { id: 'asc' }],
    include: wholeTrip,
  })

  return trips.map(toTrip)
}

export async function getTrip(userId, tripId) {
  const trip = await prisma.trip.findFirst({
    where: { id: tripId, userId },
    include: wholeTrip,
  })

  if (!trip) throw tripNotFound()

  return toTrip(trip)
}

// As part of the caller's transaction
export async function addTrip(tx, userId, trip) {
  await lockUser(tx, userId)

  if ((await tx.trip.count({ where: { userId } })) >= MAX_TRIPS) {
    throw new HttpError(
      409,
      'too_many_trips',
      `You can save up to ${MAX_TRIPS} trips. Delete one to add another.`
    )
  }

  const { id } = await tx.trip.create({
    data: { ...toColumns(trip), userId },
  })

  await addDays(tx, userId, id, trip.days)
  await addChecklist(tx, id, trip.checklist ?? FIRST_CHECKLIST)

  return toTrip(
    await tx.trip.findUniqueOrThrow({ where: { id }, include: wholeTrip })
  )
}

export async function createTrip(userId, trip) {
  return prisma.$transaction((tx) => addTrip(tx, userId, trip))
}

// Replaces the trip and its days. The checklist is changed separately.
export async function updateTrip(userId, tripId, trip) {
  return prisma.$transaction(async (tx) => {
    await lockTrip(tx, userId, tripId)

    await tx.trip.update({ where: { id: tripId }, data: toColumns(trip) })
    await tx.day.deleteMany({ where: { tripId } })
    await addDays(tx, userId, tripId, trip.days)

    return toTrip(
      await tx.trip.findUniqueOrThrow({
        where: { id: tripId },
        include: wholeTrip,
      })
    )
  })
}

// Before the first later activity. The order the user chose stays as it is.
function insertByTime(activities, activity) {
  const index = activity.time
    ? activities.findIndex(({ time }) => !time || time > activity.time)
    : -1

  activities.splice(index < 0 ? activities.length : index, 0, activity)
}

function applyChange({ startDate, endDate }, days, change) {
  let before = null

  if (change.action !== 'add') {
    const date = [...days.keys()].find((date) =>
      days.get(date).some(({ id }) => id === change.activityId)
    )

    if (!date) {
      throw new HttpError(
        409,
        'activity_not_found',
        'One of the activities is no longer in your trip.'
      )
    }

    const activities = days.get(date)
    const index = activities.findIndex(({ id }) => id === change.activityId)

    before = { ...activities[index], date }
    activities.splice(index, 1)

    if (change.action === 'remove') {
      return { action: 'remove', before, after: null }
    }
  }

  const after = before
    ? { ...before, ...change.fields }
    : { ...change.activity, date: change.date }
  const { date, ...activity } = after

  if (date < startDate || date > endDate) {
    throw new HttpError(
      409,
      'outside_trip',
      'That day is outside your trip dates.'
    )
  }

  if (!days.has(date)) days.set(date, [])
  insertByTime(days.get(date), activity)

  if (days.get(date).length > MAX_ACTIVITIES_PER_DAY) {
    throw new HttpError(
      409,
      'day_full',
      `A day can have up to ${MAX_ACTIVITIES_PER_DAY} activities.`
    )
  }

  return { action: change.action, before, after }
}

// The days of a trip with new dates. With movePlan, every day moves as far as
// the first day does.
function moveDays(trip, dates) {
  const shift = dates.movePlan
    ? toDate(dates.startDate) - toDate(trip.startDate)
    : 0

  return new Map(
    trip.days.map(({ date, activities }) => [
      toText(new Date(toDate(date).getTime() + shift)),
      [...activities],
    ])
  )
}

// Changes parts of a trip, as part of the caller's transaction. The trip is
// read after locking it, so changes saved a moment ago are kept. getChanges
// receives the trip and returns:
// - dates: { startDate, endDate, movePlan }
// - activities: a list of { action, date, activity },
//   { action, activityId, fields } or { action, activityId }
// - checklist: the whole new checklist, or null to keep it
export async function changeTrip(tx, userId, tripId, getChanges) {
  await lockTrip(tx, userId, tripId)

  const find = async () =>
    toTrip(
      await tx.trip.findUniqueOrThrow({
        where: { id: tripId },
        include: wholeTrip,
      })
    )
  const before = await find()
  const { dates, activities, checklist } = await getChanges(before)
  const { startDate, endDate } = dates
  const days = moveDays(before, dates)
  const changes = activities.map((change) => applyChange(dates, days, change))

  // Never throw plans away without being asked to
  for (const [date, planned] of days) {
    if (date >= startDate && date <= endDate) continue

    if (planned.length > 0) {
      throw new HttpError(
        409,
        'day_has_plans',
        `These activities would fall outside the new dates: ${planned.map(({ title }) => title).join(', ')}. Move or remove them first.`
      )
    }

    days.delete(date)
  }

  await tx.day.deleteMany({ where: { tripId } })
  await addDays(
    tx,
    userId,
    tripId,
    [...days].map(([date, activities]) => ({ date, activities }))
  )

  if (checklist) {
    await tx.checklistItem.deleteMany({ where: { tripId } })
    await addChecklist(tx, tripId, checklist)
  }

  await tx.trip.update({
    where: { id: tripId },
    data: { startDate: toDate(startDate), endDate: toDate(endDate) },
  })

  return { before, trip: await find(), changes }
}

export async function deleteTrip(userId, tripId) {
  await deleteDocuments(userId, tripId)
  await deleteMemories(userId, tripId)

  const { count } = await prisma.trip.deleteMany({
    where: { id: tripId, userId },
  })

  if (count === 0) throw tripNotFound()
}

export async function updateChecklist(userId, tripId, items) {
  return prisma.$transaction(async (tx) => {
    await lockTrip(tx, userId, tripId)

    await tx.checklistItem.deleteMany({ where: { tripId } })
    await addChecklist(tx, tripId, items)

    return toChecklist(
      await tx.checklistItem.findMany({
        where: { tripId },
        orderBy: { position: 'asc' },
      })
    )
  })
}
