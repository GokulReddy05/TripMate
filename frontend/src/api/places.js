// Two free map services, called directly from the browser
const TIMEOUT_MS = 4000

async function getJson(url, signal) {
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  })

  if (!response.ok) throw new Error(`status ${response.status}`)

  return response.json()
}

// Knows cities, regions and sights
async function askPhoton(text, signal) {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(text)}`

  return (await getJson(url, signal)).features ?? []
}

// Helps out when Photon is down. Its answers are made to look the same.
async function askOpenMeteo(text, signal) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?count=8&language=en&name=${encodeURIComponent(text)}`
  const { results = [] } = await getJson(url, signal)

  return results.map(({ id, name, admin1, country, longitude, latitude }) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [longitude, latitude] },
    properties: { osm_id: id, name, state: admin1, country },
  }))
}

// Returns places as GeoJSON features
export async function searchPlaces(text, signal) {
  try {
    return await askPhoton(text, signal)
  } catch (error) {
    // Stopped, because the user typed on
    if (signal.aborted) throw error

    return askOpenMeteo(text, signal)
  }
}
