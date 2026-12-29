import * as tripService from '../services/tripService.js'
import { getTripWeather } from '../services/weatherService.js'

export async function listTrips(req, res) {
  res.json({ trips: await tripService.listTrips(req.user.id) })
}

export async function createTrip(req, res) {
  const trip = await tripService.createTrip(req.user.id, req.body)

  res.status(201).json({ trip })
}

export async function getTrip(req, res) {
  const trip = await tripService.getTrip(req.user.id, req.params.tripId)

  res.json({ trip })
}

export async function updateTrip(req, res) {
  const trip = await tripService.updateTrip(
    req.user.id,
    req.params.tripId,
    req.body
  )

  res.json({ trip })
}

export async function deleteTrip(req, res) {
  await tripService.deleteTrip(req.user.id, req.params.tripId)

  res.status(204).end()
}

export async function updateChecklist(req, res) {
  const checklist = await tripService.updateChecklist(
    req.user.id,
    req.params.tripId,
    req.body.items
  )

  res.json({ checklist })
}

export async function getWeather(req, res) {
  res.json({ days: await getTripWeather(req.user.id, req.params.tripId) })
}
