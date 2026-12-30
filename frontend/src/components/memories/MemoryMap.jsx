import { useEffect, useEffectEvent, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const MAX_ZOOM = 19
const START = { center: [20, 10], zoom: 2 }

function createPin(count) {
  return L.divIcon({
    className: '',
    iconSize: [36, 36],
    // Only a number goes into this text, never anything a user wrote
    html: `<span class="flex size-9 items-center justify-center rounded-full border-2 border-white bg-indigo-600 text-sm font-bold text-white shadow-lg">${Number(count)}</span>`,
  })
}

// pins are [{ key, latitude, longitude, count, label }]. With onPick, a click on
// the map chooses a place. center is where to start when there are no pins.
const MemoryMap = ({ pins, center, onOpen, onPick, label, className }) => {
  const boxRef = useRef(null)
  const mapRef = useRef(null)
  const pinsRef = useRef(null)
  const handleOpen = useEffectEvent((key) => onOpen?.(key))
  const handlePick = useEffectEvent(({ latlng }) => {
    const { lat, lng } = latlng.wrap()
    onPick?.({ latitude: lat, longitude: lng })
  })

  useEffect(() => {
    const map = L.map(boxRef.current, {
      ...START,
      // So that scrolling the page doesn't zoom the map
      scrollWheelZoom: false,
      worldCopyJump: true,
    })

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: MAX_ZOOM,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(map)

    map.on('click', handlePick)
    pinsRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    // The size can change, for example when a dialog opens
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(boxRef.current)

    return () => {
      observer.disconnect()
      map.remove()
    }
  }, [])

  // As text, so that the map only moves when something really changed
  const pinsText = JSON.stringify(pins)
  const centerText = JSON.stringify(center ?? null)

  useEffect(() => {
    const shown = JSON.parse(pinsText)
    const start = JSON.parse(centerText)
    const map = mapRef.current

    pinsRef.current.clearLayers()

    for (const { key, latitude, longitude, count, label } of shown) {
      L.marker([latitude, longitude], {
        icon: createPin(count),
        title: label,
        alt: label,
      })
        .on('click', () => handleOpen(key))
        .addTo(pinsRef.current)
    }

    if (shown.length > 0) {
      map.fitBounds(
        shown.map(({ latitude, longitude }) => [latitude, longitude]),
        { padding: [40, 40], maxZoom: 13, animate: false }
      )
    } else if (start) {
      map.setView(start, 11, { animate: false })
    } else {
      map.setView(START.center, START.zoom, { animate: false })
    }
  }, [pinsText, centerText])

  return (
    // "isolate" keeps the map below the menus of the page
    <div
      ref={boxRef}
      role="region"
      aria-label={label}
      className={`isolate overflow-hidden bg-slate-100 ${className}`}
    />
  )
}

export default MemoryMap
