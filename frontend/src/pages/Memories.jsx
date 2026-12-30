import { useEffect, useState } from 'react'
import { Camera, ImageOff, Lock, Plus } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchMemories } from '../api/memories'
import Footer from '../components/common/Footer'
import Navbar from '../components/common/Navbar'
import PageHeader from '../components/common/PageHeader'
import AddPhotosDialog from '../components/memories/AddPhotosDialog'
import MemoryDialog from '../components/memories/MemoryDialog'
import MemoryMap from '../components/memories/MemoryMap'
import { useData } from '../context/useData'
import { groupByDay, groupByPlace } from '../utils/photos'
import { formatDate } from '../utils/tripDates'
import { sortTrips } from '../utils/tripInfo'

const sortByDate = (memories) =>
  [...memories].sort((a, b) => a.takenOn.localeCompare(b.takenOn))

const Memories = () => {
  const trips = sortTrips(useData().trips)
  const [searchParams, setSearchParams] = useSearchParams()
  // One trip, or all of them
  const trip = trips.find(({ id }) => id === searchParams.get('trip'))

  // Null while loading
  const [memories, setMemories] = useState(null)
  const [error, setError] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  // The open photo and the ones to move between: { id, ids }
  const [opened, setOpened] = useState(null)

  useEffect(() => {
    fetchMemories()
      .then(setMemories)
      .catch((error) =>
        setError(`Your photos could not be loaded. ${error.message}`)
      )
  }, [])

  const shown =
    memories?.filter(({ tripId }) => !trip || tripId === trip.id) ?? []
  const places = groupByPlace(shown)
  const openedMemories =
    opened &&
    opened.ids
      .map((id) => memories.find((memory) => memory.id === id))
      .filter(Boolean)

  const open = (id, list) =>
    setOpened({ id, ids: list.map((memory) => memory.id) })

  function handleRemoved(id) {
    setMemories((current) => current.filter((memory) => memory.id !== id))
    setOpened(null)
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-4 my-8 sm:mx-6 lg:mx-10 lg:min-h-[calc(100vh-9rem)]">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <PageHeader
            title="Your"
            accent="Memories"
            description="Photos from your trips, and where you took them."
          />

          {trips.length > 0 && (
            <div className="flex min-w-0 flex-wrap gap-3">
              <select
                aria-label="Choose a trip"
                value={trip?.id ?? ''}
                onChange={(e) =>
                  setSearchParams(e.target.value ? { trip: e.target.value } : {})
                }
                className="min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-400 sm:max-w-60"
              >
                <option value="">All trips</option>
                {trips.map(({ id, journeyName }) => (
                  <option key={id} value={id}>
                    {journeyName}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setIsAdding(true)}
                disabled={!memories}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                <Plus size={18} />
                Add Photos
              </button>
            </div>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
          >
            {error}
          </p>
        )}

        {!memories && !error && (
          <p className="py-16 text-center text-sm text-slate-500">
            Loading your photos...
          </p>
        )}

        {memories && shown.length === 0 && (
          <section className="mt-6 rounded-3xl bg-white px-6 py-12 text-center shadow-sm">
            <Camera size={40} className="mx-auto text-indigo-600" />

            <h2 className="mt-4 text-xl font-bold text-slate-900">
              No photos yet
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {trips.length > 0
                ? `Add photos from ${trip ? trip.journeyName : 'a trip'} and they will show up here and on a map.`
                : 'Photos belong to a trip, so plan one first.'}
            </p>

            {trips.length === 0 && (
              <Link
                to="/plan-trip"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                <Plus size={18} />
                Plan your first trip
              </Link>
            )}
          </section>
        )}

        {shown.length > 0 && (
          <>
            {/* Map */}
            {places.length > 0 ? (
              <MemoryMap
                label="Map of your photos"
                pins={places.map((group) => ({
                  key: group[0].id,
                  latitude: group[0].latitude,
                  longitude: group[0].longitude,
                  count: group.length,
                  label: `${group.length} photo${group.length === 1 ? '' : 's'}${group[0].caption ? `: ${group[0].caption}` : ''}`,
                }))}
                onOpen={(key) =>
                  open(
                    key,
                    places.find((group) => group[0].id === key)
                  )
                }
                className="mt-6 h-80 rounded-3xl shadow-sm lg:h-96"
              />
            ) : (
              <p className="mt-6 rounded-3xl bg-white px-6 py-5 text-center text-sm text-slate-500 shadow-sm">
                None of these photos has a place yet. Open one to put it on the
                map.
              </p>
            )}

            {/* Days */}
            {groupByDay(shown).map((day) => (
              <section
                key={day.key}
                className="mt-4 rounded-3xl bg-white px-6 py-5 shadow-sm"
              >
                <h2 className="text-lg font-bold text-slate-900">
                  {formatDate(day.date)}
                </h2>

                {!trip && (
                  <p className="break-words text-sm text-slate-500">
                    {trips.find(({ id }) => id === day.tripId)?.journeyName}
                  </p>
                )}

                <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {day.memories.map((memory) => (
                    <li key={memory.id}>
                      <button
                        type="button"
                        onClick={() => open(memory.id, shown)}
                        aria-label={`Open photo${memory.caption ? `: ${memory.caption}` : ''}`}
                        className="block w-full text-left"
                      >
                        <span className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-indigo-50">
                          {memory.url ? (
                            <img
                              src={memory.url}
                              alt=""
                              loading="lazy"
                              className="h-full w-full object-cover transition hover:scale-105"
                            />
                          ) : (
                            <ImageOff size={28} className="text-indigo-600" />
                          )}
                        </span>

                        {memory.caption && (
                          <span className="mt-1.5 line-clamp-2 break-words text-sm text-slate-600">
                            {memory.caption}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}

        <p className="mt-4 flex items-start justify-center gap-2 text-xs text-slate-500">
          <Lock size={14} className="mt-px shrink-0 text-indigo-600" />
          Only your account can open these photos. They are never sent to the AI.
        </p>
      </main>

      <Footer />

      {isAdding && (
        <AddPhotosDialog
          trips={trips}
          startTripId={(trip ?? trips[0]).id}
          onAdded={(memory) =>
            setMemories((current) => sortByDate([...current, memory]))
          }
          onClose={() => setIsAdding(false)}
        />
      )}

      {openedMemories?.some(({ id }) => id === opened.id) && (
        <MemoryDialog
          memories={openedMemories}
          memoryId={opened.id}
          trips={trips}
          onShow={(id) => setOpened({ ...opened, id })}
          onChanged={(changed) =>
            setMemories((current) =>
              sortByDate(
                current.map((memory) =>
                  memory.id === changed.id ? changed : memory
                )
              )
            )
          }
          onRemoved={handleRemoved}
          onClose={() => setOpened(null)}
        />
      )}
    </div>
  )
}

export default Memories
