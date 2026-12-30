const MAX_SIDE = 1600
// The backend takes photos of up to 2 MB
const MAX_BYTES = 2 * 1024 * 1024
const QUALITIES = [0.8, 0.6, 0.4]

const pad = (value) => String(value).padStart(2, '0')

// The date and place that the camera wrote in the photo, if any
async function readDetails(file) {
  try {
    // Only loaded when someone adds a photo
    const { default: exifr } = await import('exifr')
    const { DateTimeOriginal: date, latitude, longitude } =
      (await exifr.parse(file, {
        pick: [
          'DateTimeOriginal',
          'GPSLatitude',
          'GPSLatitudeRef',
          'GPSLongitude',
          'GPSLongitudeRef',
        ],
      })) ?? {}
    const hasPlace =
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      // What some cameras write when they don't know
      (latitude !== 0 || longitude !== 0)

    return {
      takenOn:
        date instanceof Date && !Number.isNaN(date.getTime())
          ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
          : null,
      latitude: hasPlace ? latitude : null,
      longitude: hasPlace ? longitude : null,
    }
  } catch {
    return { takenOn: null, latitude: null, longitude: null }
  }
}

// A smaller JPG copy, without the hidden details of the original
async function shrink(file) {
  let image

  try {
    image = await createImageBitmap(file)
  } catch {
    throw new Error('This photo type does not work here. Try a JPG or PNG.')
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))

  const context = canvas.getContext('2d')
  // JPG has no transparency, so those parts would turn black
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()

  for (const quality of QUALITIES) {
    const copy = await new Promise((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', quality)
    })

    if (copy && copy.size <= MAX_BYTES) {
      return { file: copy, width: canvas.width, height: canvas.height }
    }
  }

  throw new Error('This photo is too large.')
}

// A chosen photo, ready to upload. Without a date it goes to the first day of
// the trip.
export async function preparePhoto(file, trip) {
  const [details, copy] = await Promise.all([readDetails(file), shrink(file)])

  return {
    ...copy,
    ...details,
    takenOn: details.takenOn ?? trip.startDate,
    caption: '',
  }
}

export const hasPlace = ({ latitude }) => latitude !== null

// Photos taken at the same spot, about 10 metres, share one pin
export function groupByPlace(memories) {
  const places = new Map()

  for (const memory of memories.filter(hasPlace)) {
    const key = `${memory.latitude.toFixed(4)} ${memory.longitude.toFixed(4)}`
    places.set(key, [...(places.get(key) ?? []), memory])
  }

  return [...places.values()]
}

// [{ date, tripId, memories }], keeping their order
export function groupByDay(memories) {
  const days = new Map()

  for (const memory of memories) {
    const { takenOn: date, tripId } = memory
    const key = `${date} ${tripId}`
    const day = days.get(key) ?? { key, date, tripId, memories: [] }
    days.set(key, { ...day, memories: [...day.memories, memory] })
  }

  return [...days.values()]
}
