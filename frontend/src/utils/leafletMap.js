import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const MAX_ZOOM = 19

const link = (url, name) =>
  `<a href="${url}" target="_blank" rel="noopener">${name}</a>`

// Streets and place names. With a terrain map they only start when zoomed in.
function addStreets(map, minZoom = 0) {
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    minZoom,
    maxZoom: MAX_ZOOM,
    attribution: `&copy; ${link('https://www.openstreetmap.org/copyright', 'OpenStreetMap')}`,
  }).addTo(map)
}

const LAST_TERRAIN_ZOOM = 4

function addTerrain(map) {
  L.tileLayer(
    'https://tiles.openfreemap.org/natural_earth/ne2sr/{z}/{x}/{y}.png',
    {
      maxZoom: LAST_TERRAIN_ZOOM,
      className: 'terrain',
      attribution: `${link('https://openfreemap.org', 'OpenFreeMap')}, ${link('https://www.naturalearthdata.com', 'Natural Earth')}`,
    }
  ).addTo(map)
  addStreets(map, LAST_TERRAIN_ZOOM + 1)
}

// A map in this element. onResize runs when the size of the element changes.
// Returns { map, remove }.
export function createMap(element, { isTerrain, onResize, ...options }) {
  const map = L.map(element, { maxZoom: MAX_ZOOM, ...options })

  if (isTerrain) addTerrain(map)
  else addStreets(map)

  const observer = new ResizeObserver(() => {
    map.invalidateSize({ animate: false })
    onResize?.(map)
  })
  observer.observe(element)

  return {
    map,
    remove() {
      observer.disconnect()
      map.remove()
    },
  }
}
