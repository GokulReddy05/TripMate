import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createTestEmail, createTestUser, removeTestUser } from './helpers.js'

const { prisma } = await import('../src/lib/prisma.js')

let user

before(async () => {
  user = await createTestUser()
})

after(async () => {
  await user?.remove()
  await prisma.$disconnect()
})

test('the database refuses a password that is not hashed', async () => {
  const email = createTestEmail()

  try {
    await assert.rejects(
      prisma.user.create({
        data: { name: 'Asha', email, password: 'plain text' },
      }),
      /users_password_check/
    )
  } finally {
    await removeTestUser(email)
  }
})

test('the database refuses trips that make no sense', async () => {
  const trip = {
    userId: user.id,
    journeyName: 'Kyoto',
    travelType: 'Solo',
    placeName: 'Kyoto',
    startDate: new Date('2027-01-24'),
    endDate: new Date('2027-01-22'),
  }

  await assert.rejects(prisma.trip.create({ data: trip }), /trips_dates_check/)
})

test('deleting a user deletes everything that belongs to them', async () => {
  const trip = await prisma.trip.create({
    data: {
      userId: user.id,
      journeyName: 'Kyoto',
      travelType: 'Solo',
      placeName: 'Kyoto',
      startDate: new Date('2027-01-22'),
      endDate: new Date('2027-01-24'),
      days: {
        create: {
          date: new Date('2027-01-22'),
          activities: {
            create: { category: 'Cafe', title: 'Matcha', position: 0 },
          },
        },
      },
    },
    include: { days: true },
  })
  await prisma.savedPlace.create({
    data: { userId: user.id, placeId: 'kyoto' },
  })

  await prisma.user.delete({ where: { id: user.id } })

  const where = { userId: user.id }
  assert.equal(await prisma.session.count({ where }), 0)
  assert.equal(await prisma.savedPlace.count({ where }), 0)
  assert.equal(await prisma.trip.count({ where }), 0)
  assert.equal(await prisma.day.count({ where: { tripId: trip.id } }), 0)
  assert.equal(
    await prisma.activity.count({ where: { dayId: trip.days[0].id } }),
    0
  )
})
