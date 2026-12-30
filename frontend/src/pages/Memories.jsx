import { useEffect, useState } from 'react'
import { Lightbulb, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchMemories } from '../api/memories'
import tripPreview from '../assets/images/trip-preview.png'
import Navbar from '../components/common/Navbar'
import AddPhotosDialog from '../components/memories/AddPhotosDialog'
import AllPhotosDialog from '../components/memories/AllPhotosDialog'
import MapToolbar from '../components/memories/MapToolbar'
import MemoryDialog from '../components/memories/MemoryDialog'
import RecentTrips from '../components/memories/RecentTrips'
import TripMap from '../components/memories/TripMap'
import TripPanel from '../components/memories/TripPanel'
import { useData } from '../context/useData'
import {
  formatMonth,
  getPinnedTrips,
  matchesSearch,
} from '../utils/memoryInfo'
import { groupByPlace } from '../utils/photos'
import { formatDate } from '../utils/tripDates'
import { getNextTrip, sortTrips } from '../utils/tripInfo'

const sortByDate = (memories) =>
  [...memories].sort((a, b) => a.takenOn.localeCompare(b.takenOn))

const isInView = ({ photos, notes }, view) =>
  view === 'Photos' || view === 'Places'
    ? photos.length > 0
    : view !== 'Notes' || notes > 0

// On small screens an open trip would hide the map
const isWide = () => window.matchMedia('(min-width: 1024px)').matches

const Memories = () => {
  const trips = sortTrips(useData().trips)
  // Null while loading
  const [memories, setMemories] = useState(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [view, setView] = useState('All')
  const [year, setYear] = useState('')
  // Undefined until the user opens or closes a trip
  const [chosenId, setChosenId] = useState(undefined)
  const [isAdding, setIsAdding] = useState(false)
  const [isListOpen, setIsListOpen] = useState(false)
  // The open photo
  const [photoId, setPhotoId] = useState(null)

  useEffect(() => {
    fetchMemories()
      .then(setMemories)
      .catch((error) => {
        // The trips are still pinned
        setMemories([])
        setError(`Your photos could not be loaded. ${error.message}`)
      })
  }, [])

  const pinnedTrips = getPinnedTrips(trips, memories ?? [])
  const years = [
    ...new Set(pinnedTrips.map(({ trip }) => trip.startDate.slice(0, 4))),
  ]
  const shown = pinnedTrips.filter(
    (pinned) =>
      isInView(pinned, view) &&
      (!year || pinned.trip.startDate.startsWith(year)) &&
      matchesSearch(pinned, search)
  )
  const selected =
    chosenId === undefined
      ? isWide()
        ? shown[0]
        : undefined
      : shown.find(({ id }) => id === chosenId)
  const photoTrip = pinnedTrips.find(({ photos }) =>
    photos.some(({ id }) => id === photoId)
  )

  // "Places" shows where the photos were taken, of the open trip or of all
  const isPlaces = view === 'Places'
  const places = isPlaces
    ? (selected ? [selected] : shown).flatMap(({ photos, color }) =>
        groupByPlace(photos).map((group) => ({ group, color }))
      )
    : []
  const onMap = shown.filter(({ position }) => position)
  const pins = isPlaces
    ? places.map(({ group, color }) => ({
        key: group[0].id,
        latitude: group[0].latitude,
        longitude: group[0].longitude,
        image: group[0].url,
        count: group.length > 1 ? group.length : 0,
        color,
        label: `Open photo${group[0].caption ? `: ${group[0].caption}` : ''}`,
      }))
    : onMap.map(({ id, trip, position, placeName, image, color, photos }) => ({
        key: id,
        ...position,
        image: image ?? tripPreview,
        count: photos.length,
        color,
        title: trip.destination?.properties?.name ?? placeName,
        subtitle: formatMonth(trip.startDate),
        label: `${trip.journeyName}, ${placeName}, ${formatMonth(trip.startDate)}`,
      }))
  const toPair = ({ latitude, longitude }) => [latitude, longitude]
  // Oldest trip first
  const journey = isPlaces
    ? []
    : onMap
        .filter(({ isVisited }) => isVisited)
        .map(({ position }) => toPair(position))
        .reverse()
  const route =
    isPlaces && selected ? places.map(({ group }) => toPair(group[0])) : []

  const nextTrip = getNextTrip(trips)
  const emptyText =
    pinnedTrips.length > 0
      ? isPlaces && shown.length > 0
        ? 'None of these photos has a place yet. Open one to put it on the map.'
        : 'Nothing matches. Try another search or filter.'
      : nextTrip
        ? `${nextTrip.journeyName} will be pinned here by itself after it ends on ${formatDate(nextTrip.endDate)}.`
        : 'A trip is pinned here by itself once it is completed.'

  const handleAdded = (memory) =>
    setMemories((current) => sortByDate([...current, memory]))

  return (
    // The map fills the window, so this page has no footer
    <div className="flex h-dvh min-h-[38rem] flex-col bg-sky-100">
      <Navbar />

      <main className="relative flex min-h-0 flex-1">
        <h2 className="sr-only">Your Memories</h2>

        <div className="relative min-w-0 flex-1">
          <TripMap
            pins={pins}
            journey={journey}
            route={route}
            selectedKey={selected?.id}
            onOpen={isPlaces ? setPhotoId : setChosenId}
          />

          <MapToolbar
            search={search}
            onSearch={setSearch}
            view={view}
            onView={setView}
            years={years}
            year={year}
            onYear={setYear}
            canAdd={trips.length > 0 && memories !== null && !error}
            onAdd={() => setIsAdding(true)}
          />

          {error && (
            <p
              role="alert"
              className="absolute inset-x-4 top-44 z-20 mx-auto max-w-md rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600 shadow-md lg:top-20"
            >
              {error}
            </p>
          )}

          {memories && pins.length === 0 && (
            <section className="absolute inset-x-4 top-1/3 z-10 mx-auto max-w-sm rounded-2xl bg-white p-6 text-center shadow-lg">
              <MapPin size={32} className="mx-auto text-indigo-600" />
              <p className="mt-3 break-words text-sm text-slate-600">
                {emptyText}
              </p>

              {trips.length === 0 && (
                <Link
                  to="/plan-trip"
                  className="mt-4 inline-block rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  Plan your first trip
                </Link>
              )}
            </section>
          )}

          {(journey.length > 1 || route.length > 1) && (
            <div className="absolute left-4 top-72 z-10 mt-2 hidden space-y-1.5 rounded-xl bg-white/95 px-3 py-2.5 text-xs text-slate-700 shadow-md [@media(min-width:1024px)_and_(min-height:760px)]:block">
              {journey.length > 1 && (
                <p className="flex items-center gap-2">
                  <span className="w-5 border-t-2 border-dashed border-indigo-700" />
                  From trip to trip
                </p>
              )}
              {route.length > 1 && (
                <p className="flex items-center gap-2">
                  <span className="w-5 border-t-2 border-orange-600" />
                  Trip route
                </p>
              )}
            </div>
          )}

          {shown.length > 0 && (
            <RecentTrips
              trips={shown}
              selectedId={selected?.id}
              onOpen={setChosenId}
            />
          )}

          <p className="absolute bottom-1.5 left-4 z-10 hidden items-center gap-1.5 text-xs text-slate-700 md:flex">
            <Lightbulb size={14} className="text-indigo-600" />
            Trips are pinned by themselves once they are completed.
          </p>
        </div>

        {selected && (
          <TripPanel
            key={selected.id}
            pinned={selected}
            onOpenPhoto={setPhotoId}
            onViewAll={() => setIsListOpen(true)}
            onAdd={() => setIsAdding(true)}
            onClose={() => setChosenId(null)}
          />
        )}
      </main>

      {isAdding && (
        <AddPhotosDialog
          trips={trips}
          startTripId={(selected?.trip ?? trips[0]).id}
          onAdded={handleAdded}
          onClose={() => setIsAdding(false)}
        />
      )}

      {isListOpen && selected && (
        <AllPhotosDialog
          pinned={selected}
          onOpenPhoto={setPhotoId}
          onClose={() => setIsListOpen(false)}
        />
      )}

      {photoTrip && (
        <MemoryDialog
          pinned={photoTrip}
          memoryId={photoId}
          onShow={setPhotoId}
          onChanged={(changed) =>
            setMemories((current) =>
              sortByDate(
                current.map((memory) =>
                  memory.id === changed.id ? changed : memory
                )
              )
            )
          }
          onRemoved={(id) => {
            setPhotoId(null)
            setMemories((current) =>
              current.filter((memory) => memory.id !== id)
            )
          }}
          onClose={() => setPhotoId(null)}
        />
      )}
    </div>
  )
}

export default Memories
