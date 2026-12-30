import { getExpiryNote } from './documentInfo'
import { daysBetween } from './tripDates'

const TRIP_DAYS = 7
const TO_DO_DAYS = 14

// What needs the user's attention, following their notification settings.
// Each is { id, kind, title, text, to }.
export function getReminders({ trips, documents, profile, today }) {
  const reminders = []

  for (const trip of trips) {
    const days = daysBetween(today, trip.startDate)
    if (days < 0) continue

    const to = `/itinerary?trip=${trip.id}`
    const when =
      days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`

    if (profile.notifyTrips && days <= TRIP_DAYS) {
      reminders.push({
        id: `trip-${trip.id}`,
        kind: 'trip',
        title: trip.journeyName,
        text: `Your trip starts ${when}.`,
        to,
      })
    }

    const left = trip.checklist.filter((item) => !item.isDone).length

    if (profile.notifyToDos && days <= TO_DO_DAYS && left > 0) {
      reminders.push({
        id: `to-do-${trip.id}`,
        kind: 'toDo',
        title: `${left} ${left === 1 ? 'thing' : 'things'} left to do`,
        text: `${trip.journeyName} starts ${when}.`,
        to: '/',
      })
    }
  }

  if (profile.notifyDocuments) {
    for (const document of documents) {
      const trip = trips.find(({ id }) => id === document.tripId)
      const note =
        trip && trip.endDate >= today && getExpiryNote(document, trip)

      if (note && note.tone !== 'good') {
        reminders.push({
          id: `document-${document.id}`,
          kind: 'document',
          title: document.name,
          text: note.text,
          to: `/itinerary?trip=${trip.id}&tab=essentials`,
        })
      }
    }
  }

  return reminders
}
