import * as profileService from '../services/profileService.js'

export async function getProfile(req, res) {
  res.json({ profile: await profileService.getProfile(req.user.id) })
}

export async function getPassportNumber(req, res) {
  res.json({
    passportNumber: await profileService.getPassportNumber(req.user.id),
  })
}

export async function updateProfile(req, res) {
  const profile = await profileService.updateProfile(req.user.id, req.body)

  res.json({ profile })
}

export async function savePlace(req, res) {
  await profileService.savePlace(req.user.id, req.params.placeId)

  res.status(204).end()
}

export async function removePlace(req, res) {
  await profileService.removePlace(req.user.id, req.params.placeId)

  res.status(204).end()
}

export async function deleteData(req, res) {
  await profileService.deleteData(req.user.id)

  res.status(204).end()
}
