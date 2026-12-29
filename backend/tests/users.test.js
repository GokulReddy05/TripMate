import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createTestUser } from './helpers.js'

const { prisma } = await import('../src/lib/prisma.js')

after(() => prisma.$disconnect())

test('the users table follows Supabase accounts', async () => {
  const user = await createTestUser({
    full_name: ` ${'Asha '.repeat(20)}`,
    avatar_url: 'https://example.com/asha.png',
  })

  try {
    const saved = await prisma.user.findUnique({ where: { id: user.id } })

    // Google sends full_name, and long names are shortened to fit
    assert.equal(saved.name.length, 40)
    assert.equal(saved.email, user.email)
    assert.equal(saved.avatarUrl, 'https://example.com/asha.png')
    assert.ok(saved.emailVerifiedAt)
    assert.ok(saved.lastLoginAt)
    assert.ok(saved.createdAt && saved.updatedAt)

    // Logging in again keeps a name that was changed in the app
    await prisma.user.update({ where: { id: user.id }, data: { name: 'Asha' } })
    await prisma.$executeRaw`UPDATE auth.users SET last_sign_in_at = now() WHERE id = ${user.id}::uuid`
    const again = await prisma.user.findUnique({ where: { id: user.id } })
    assert.equal(again.name, 'Asha')
    assert.ok(again.lastLoginAt > saved.lastLoginAt)

    await prisma.trip.create({
      data: {
        userId: user.id,
        journeyName: 'Kyoto',
        travelType: 'Solo',
        placeName: 'Kyoto',
        startDate: new Date('2027-01-22'),
        endDate: new Date('2027-01-24'),
      },
    })
    await prisma.savedPlace.create({
      data: { userId: user.id, placeId: 'kyoto' },
    })
  } finally {
    await user.remove()
  }

  // Deleting the account deletes everything that belongs to it
  const where = { userId: user.id }
  assert.equal(await prisma.user.count({ where: { id: user.id } }), 0)
  assert.equal(await prisma.trip.count({ where }), 0)
  assert.equal(await prisma.savedPlace.count({ where }), 0)
})

test('missing or unsafe account details are handled', async () => {
  const user = await createTestUser({ name: '  ', avatar_url: 'javascript:x' })

  try {
    const saved = await prisma.user.findUnique({ where: { id: user.id } })

    assert.equal(saved.name, user.email.split('@')[0].slice(0, 40))
    assert.equal(saved.avatarUrl, null)
  } finally {
    await user.remove()
  }
})
