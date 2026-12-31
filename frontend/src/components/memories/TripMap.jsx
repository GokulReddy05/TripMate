import { useEffect, useEffectEvent, useRef, useState } from 'react'
import L from 'leaflet'
import { LocateFixed, Minus, Navigation, Plus } from 'lucide-react'
import { createMap } from '../../utils/leafletMap'

const WORLD = [
  [-85, -180],
  [85, 180],
]
const OCEANS = [
  ['North Atlantic Ocean', 32, -42],
  ['South Atlantic Ocean', -28, -16],
  ['Indian Ocean', -24, 78],
  ['Pacific Ocean', 22, 165],
  ['Pacific Ocean', -18, -128],
]
const LAST_OCEAN_ZOOM = 4
// Two trips to one place stand next to each other
const PIN_WIDTH = 84
const PLANE =
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="#4338ca" stroke="#fff" stroke-width="1" aria-hidden="true"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>'

// Built from elements, so that names the user wrote stay plain text
function createElement(tag, className, text = '') {
  const element = document.createElement(tag)
  element.className = className
  element.textContent = text

  return element
}

function createPicture({ image, count, color }, size) {
  const box = createElement('span', 'relative block')
  const circle = createElement(
    'span',
    `block ${size} overflow-hidden rounded-full border-2 bg-indigo-50 shadow-lg ring-2 ring-white`
  )
  circle.style.borderColor = color

  if (image) {
    const picture = createElement('img', 'h-full w-full object-cover')
    picture.src = image
    picture.alt = ''
    circle.append(picture)
  }

  box.append(circle)

  if (count > 0) {
    const badge = createElement(
      'span',
      'absolute -right-2 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white px-1 text-[11px] font-bold text-white',
      count
    )
    badge.style.backgroundColor = color
    box.append(badge)
  }

  return box
}

function createIcon(pin, shift) {
  const root = createElement('span', 'flex flex-col items-center font-sans')

  if (!pin.title) {
    root.append(createPicture(pin, 'size-11'))
    return L.divIcon({
      className: '',
      html: root,
      iconSize: [44, 44],
    })
  }

  const point = createElement(
    'span',
    '-mt-0.5 border-x-[9px] border-t-[12px] border-x-transparent'
  )
  point.style.borderTopColor = pin.color
  const label = createElement(
    'span',
    'mt-0.5 block max-w-28 rounded-lg bg-white px-2.5 py-1 text-center shadow-md'
  )
  label.append(
    createElement(
      'span',
      'block truncate text-xs font-bold text-slate-900',
      pin.title
    ),
    createElement('span', 'block text-[10px] text-slate-500', pin.subtitle)
  )
  root.append(createPicture(pin, 'size-16'), point, label)

  return L.divIcon({
    className: '',
    html: root,
    iconSize: [112, 116],
    // The tip of the pin
    iconAnchor: [56 - shift * PIN_WIDTH, 74],
  })
}

const toPoint = ([latitude, longitude]) =>
  L.CRS.EPSG3857.latLngToPoint(L.latLng(latitude, longitude), 0)

// A curved line with a plane in the middle
function drawJourney(layer, from, to) {
  const [a, b] = [toPoint(from), toPoint(to)]
  const distance = a.distanceTo(b)
  if (distance < 0.5) return

  const top = L.point((a.x + b.x) / 2, (a.y + b.y) / 2 - distance * 0.25)
  const at = (t) =>
    L.CRS.EPSG3857.pointToLatLng(
      L.point(
        (1 - t) ** 2 * a.x + 2 * t * (1 - t) * top.x + t ** 2 * b.x,
        (1 - t) ** 2 * a.y + 2 * t * (1 - t) * top.y + t ** 2 * b.y
      ),
      0
    )

  L.polyline(
    Array.from({ length: 41 }, (_, index) => at(index / 40)),
    { color: '#4338ca', weight: 2, dashArray: '6 6', interactive: false }
  ).addTo(layer)

  // The icon itself points to the top right
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 45
  L.marker(at(0.5), {
    interactive: false,
    keyboard: false,
    icon: L.divIcon({
      className: '',
      iconSize: [22, 22],
      html: `<span style="display:block;transform:rotate(${angle}deg)">${PLANE}</span>`,
    }),
  }).addTo(layer)
}

// Room for the search on top, the buttons on the left and the trips below
const getPadding = (map) => ({
  paddingTopLeft: [map.getSize().x > 800 ? 190 : 80, 150],
  paddingBottomRight: [70, Math.min(230, map.getSize().y / 3)],
})

function fitPins(map, pins, animate) {
  if (!map) return

  if (pins.length === 0) {
    map.setView([25, 10], map.getMinZoom(), { animate })
    return
  }

  map.fitBounds(
    pins.map(({ latitude, longitude }) => [latitude, longitude]),
    {
      ...getPadding(map),
      maxZoom: pins[0].title ? 5 : 13,
      animate,
    }
  )
}

const mapButton =
  'flex size-10 items-center justify-center bg-white text-slate-700 transition hover:text-indigo-600'

// pins: [{ key, latitude, longitude, image, count, color, label, title,
// subtitle }]. Without a title it is a small one, for photos.
// journey and route are lists of [latitude, longitude]: between trips, and
// between the photos of one trip.
const TripMap = ({ pins, journey, route, selectedKey, onOpen }) => {
  const boxRef = useRef(null)
  const mapRef = useRef(null)
  const pinsRef = useRef(null)
  const meRef = useRef(null)
  // Until the user moves the map, it keeps showing everything
  const wasMovedRef = useRef(false)
  const [locationText, setLocationText] = useState('')

  const handleOpen = useEffectEvent((key) => onOpen(key))

  const showAll = useEffectEvent(() => fitPins(mapRef.current?.map, pins, false))

  const handleResize = useEffectEvent((map) => {
    // The world is never narrower than the map
    const width = Math.max(map.getSize().x, 256)
    map.setMinZoom(Math.ceil(Math.log2(width / 256) * 4) / 4)
    if (!wasMovedRef.current) showAll()
  })

  useEffect(() => {
    const created = createMap(boxRef.current, {
      isTerrain: true,
      onResize: (map) => handleResize(map),
      center: [25, 10],
      zoom: 2,
      zoomSnap: 0.25,
      zoomControl: false,
      maxBounds: WORLD,
      maxBoundsViscosity: 1,
    })
    const { map } = created
    const oceans = L.layerGroup(
      OCEANS.map(([name, latitude, longitude]) =>
        L.marker([latitude, longitude], {
          interactive: false,
          keyboard: false,
          icon: L.divIcon({
            className: '',
            iconSize: [100, 48],
            html: `<span class="block text-center font-sans text-[11px] font-medium uppercase italic leading-4 tracking-widest text-blue-800/70">${name}</span>`,
          }),
        })
      )
    ).addTo(map)

    map.on('zoomend', () => {
      if (map.getZoom() > LAST_OCEAN_ZOOM) oceans.remove()
      else oceans.addTo(map)
    })
    map.on('dragstart', () => {
      wasMovedRef.current = true
    })
    boxRef.current.addEventListener('wheel', () => {
      wasMovedRef.current = true
    })

    pinsRef.current = L.layerGroup().addTo(map)
    mapRef.current = created

    return () => {
      created.remove()
      mapRef.current = null
    }
  }, [])

  // As text, so that the map only changes when something really changed
  const text = JSON.stringify({ pins, journey, route })

  useEffect(() => {
    const layer = pinsRef.current
    const shown = JSON.parse(text)
    const samePlace = new Map()

    layer.clearLayers()

    shown.journey
      .slice(1)
      .forEach((to, index) => drawJourney(layer, shown.journey[index], to))

    if (shown.route.length > 1) {
      L.polyline(shown.route, {
        color: '#ea580c',
        weight: 3,
        interactive: false,
      }).addTo(layer)
    }

    for (const pin of shown.pins) {
      const place = `${pin.latitude.toFixed(1)} ${pin.longitude.toFixed(1)}`
      const shift = pin.title ? (samePlace.get(place) ?? 0) : 0
      samePlace.set(place, shift + 1)

      const marker = L.marker([pin.latitude, pin.longitude], {
        icon: createIcon(pin, shift),
        riseOnHover: true,
      })
        .on('click', () => handleOpen(pin.key))
        .addTo(layer)
      marker.getElement()?.setAttribute('aria-label', pin.label)
    }

    wasMovedRef.current = false
    showAll()
  }, [text])

  const showSelected = useEffectEvent((key) => {
    const pin = pins.find((item) => item.key === key)

    if (pin && wasMovedRef.current) {
      const { map } = mapRef.current
      map.panInside([pin.latitude, pin.longitude], getPadding(map))
    }
  })

  useEffect(() => {
    if (selectedKey) showSelected(selectedKey)
  }, [selectedKey])

  function handleZoom(amount) {
    wasMovedRef.current = true
    mapRef.current.map.setZoom(mapRef.current.map.getZoom() + amount)
  }

  function handleShowAll() {
    wasMovedRef.current = false
    fitPins(mapRef.current.map, pins, true)
  }

  function handleLocate() {
    if (!navigator.geolocation) {
      setLocationText("This browser can't share your location.")
      return
    }

    setLocationText('Finding you...')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const map = mapRef.current?.map
        if (!map) return

        const position = [coords.latitude, coords.longitude]
        meRef.current?.remove()
        meRef.current = L.circleMarker(position, {
          radius: 8,
          color: '#fff',
          weight: 3,
          fillColor: '#2563eb',
          fillOpacity: 1,
          interactive: false,
        }).addTo(map)
        wasMovedRef.current = true
        map.setView(position, 5)
        setLocationText('')
      },
      () => setLocationText('Your location is not available.')
    )
  }

  return (
    <>
      <svg aria-hidden="true" className="absolute size-0">
        <filter id="clear-sea" colorInterpolationFilters="sRGB">
          {/* Hides the black at the poles, then what is almost white */}
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  5 5 5 0 -0.2" />
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 -20 20 -0.3" />
        </filter>
      </svg>

      <div
        ref={boxRef}
        role="region"
        aria-label="Map of your trips"
        className="isolate h-full w-full bg-[#b5dcf5]!"
      />

      <div className="absolute left-4 top-44 z-10 flex flex-col items-start gap-3 lg:top-20">
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl shadow-md">
          <button
            type="button"
            onClick={() => handleZoom(1)}
            aria-label="Zoom in"
            className={mapButton}
          >
            <Plus size={18} />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(-1)}
            aria-label="Zoom out"
            className={mapButton}
          >
            <Minus size={18} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleShowAll}
          aria-label="Show all pins"
          className={`${mapButton} rounded-xl shadow-md`}
        >
          <LocateFixed size={18} />
        </button>

        <button
          type="button"
          onClick={handleLocate}
          aria-label="My location"
          className="flex h-10 items-center gap-2 rounded-xl bg-white px-3 text-sm font-medium text-slate-700 shadow-md transition hover:text-indigo-600"
        >
          <Navigation size={16} className="text-indigo-600" />
          <span className="hidden lg:inline">My Location</span>
        </button>

        {locationText && (
          <p
            role="status"
            className="max-w-48 rounded-xl bg-white px-3 py-2 text-xs text-slate-600 shadow-md"
          >
            {locationText}
          </p>
        )}
      </div>
    </>
  )
}

export default TripMap
