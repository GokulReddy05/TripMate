import { addMonths, formatDate, getToday } from './tripDates'

// What to tell the user about an expiry date: { text, tone }, or null
export function getExpiryNote({ type, expiresOn }, trip) {
  if (!expiresOn) return null

  if (expiresOn < getToday()) {
    return { text: `Expired on ${formatDate(expiresOn)}`, tone: 'bad' }
  }

  if (trip && expiresOn < trip.endDate) {
    return {
      text: `Expires on ${formatDate(expiresOn)}, before your trip ends`,
      tone: 'bad',
    }
  }

  if (
    type === 'passport' &&
    trip &&
    expiresOn < addMonths(trip.endDate, 6)
  ) {
    return {
      text: `Expires on ${formatDate(expiresOn)}. Many countries want six months left after your trip, so check the entry rules.`,
      tone: 'warning',
    }
  }

  return { text: `Valid until ${formatDate(expiresOn)}`, tone: 'good' }
}

// 'PDF • 1.2 MB'
export function describeFile({ mimeType, sizeBytes }) {
  const kind = { 'application/pdf': 'PDF', 'image/png': 'PNG' }[mimeType]
  const kilobytes = sizeBytes / 1024
  const size =
    kilobytes < 1000
      ? `${Math.max(1, Math.round(kilobytes))} KB`
      : `${(kilobytes / 1024).toFixed(1)} MB`

  return `${kind ?? 'JPG'} • ${size}`
}
