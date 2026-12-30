import { Fragment, useEffect, useState } from 'react'
import {
  BedDouble,
  CalendarDays,
  Luggage,
  MapPin,
  Pencil,
  Plane,
  PlaneTakeoff,
  Plus,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchIsAiReady } from '../api/ai'
import { fetchDocuments } from '../api/documents'
import { fetchWeather } from '../api/trips'
import Footer from '../components/common/Footer'
import Navbar from '../components/common/Navbar'
import PageHeader from '../components/common/PageHeader'
import ActivityItem from '../components/trips/ActivityItem'
import AdjustPlanDialog from '../components/trips/AdjustPlanDialog'
import BookingDialog from '../components/trips/BookingDialog'
import BookingFiles from '../components/trips/BookingFiles'
import DayWeather from '../components/trips/DayWeather'
import TripEssentials from '../components/essentials/TripEssentials'
import FreeTime from '../components/trips/FreeTime'
import TripNotes from '../components/trips/TripNotes'
import TripStatusBadge from '../components/trips/TripStatusBadge'
import { useData } from '../context/useData'
import { sortActivities } from '../utils/bookings'
import { getFreeTime } from '../utils/freeTime'
import { getPlanFixes } from '../utils/planFixes'
import {
  addDays,
  calculateTripDays,
  formatDate,
  formatDayDate,
  getToday,
} from '../utils/tripDates'
import { formatDestination, getNextTrip, sortTrips } from '../utils/tripInfo'

const tabs = [
  { value: 'plan', label: 'Day Plan', icon: CalendarDays },
  { value: 'essentials', label: 'Essentials', icon: Luggage },
]

const bookingButtons = [
  { kind: 'flight', label: 'Add Flight', icon: Plane },
  { kind: 'hotel', label: 'Add Hotel', icon: BedDouble },
]

const Itinerary = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('tab') === 'essentials' ? 'essentials' : 'plan'

  const trips = sortTrips(useData().trips)
  const trip =
    trips.find((item) => item.id === searchParams.get('trip')) ??
    getNextTrip(trips) ??
    trips[0]

  const tripId = trip?.id

  // { tripId, days } or { tripId, error }
  const [loadedWeather, setLoadedWeather] = useState(null)

  useEffect(() => {
    if (!tripId) return

    let isCurrent = true

    fetchWeather(tripId)
      .then((days) => ({ tripId, days }))
      .catch((error) => ({ tripId, error: error.message }))
      .then((result) => {
        if (isCurrent) setLoadedWeather(result)
      })

    return () => {
      isCurrent = false
    }
  }, [tripId])

  // Tickets and hotel bookings, which can be deleted in the Essentials tab
  const [loadedDocuments, setLoadedDocuments] = useState(null)
  // 'flight' or 'hotel' while one is being added
  const [newBooking, setNewBooking] = useState(null)
  const [isAdjusting, setIsAdjusting] = useState(false)

  useEffect(() => {
    if (!tripId || tab !== 'plan') return

    let isCurrent = true

    fetchDocuments(tripId)
      .then((list) => ({ tripId, list }))
      .catch((error) => ({ tripId, list: [], error: error.message }))
      .then((result) => {
        if (isCurrent) setLoadedDocuments(result)
      })

    return () => {
      isCurrent = false
    }
  }, [tripId, tab])

  // Ignore the documents of a trip that was open before
  const documents = loadedDocuments?.tripId === tripId ? loadedDocuments : null

  function handleUploaded(document) {
    setLoadedDocuments((current) =>
      current?.tripId === document.tripId
        ? { ...current, list: [...current.list, document] }
        : current
    )
  }

  const [isAiReady, setIsAiReady] = useState(false)

  useEffect(() => {
    fetchIsAiReady()
      .then(setIsAiReady)
      .catch(() => {})
  }, [])

  // Ignore the weather of a trip that was open before
  const weather = loadedWeather?.tripId === tripId ? loadedWeather : null

  const today = getToday()

  // Every date of the trip, including days not added to the itinerary yet
  const tripDates = trip
    ? Array.from(
        { length: calculateTripDays(trip.startDate, trip.endDate) },
        (_, index) => addDays(trip.startDate, index)
      )
    : []

  // The chosen day, or today during the trip, or else the first day
  const selectedDate =
    [searchParams.get('date'), today].find((date) =>
      tripDates.includes(date)
    ) ?? tripDates[0]

  const activities = sortActivities(
    trip?.days.find((day) => day.date === selectedDate)?.activities ?? []
  )

  // What can't happen because of the flights
  const fixes = trip ? getPlanFixes(trip) : []

  const now = new Date()
  const freeTime =
    selectedDate >= today
      ? getFreeTime(activities, {
          isFirstDay: selectedDate === tripDates[0],
          isLastDay: selectedDate === tripDates.at(-1),
          now:
            selectedDate === today &&
            `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
        })
      : []

  function showFreeTime(beforeId) {
    const slot = freeTime.find((item) => item.beforeId === beforeId)

    return (
      slot && (
        <FreeTime
          key={`${trip.id} ${selectedDate} ${slot.from} ${slot.to}`}
          trip={trip}
          date={selectedDate}
          from={slot.from}
          to={slot.to}
          isAiReady={isAiReady}
        />
      )
    )
  }

  const dayWeather = weather?.days?.find((day) => day.date === selectedDate)

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      {/* On large screens the day fills the window, and the footer comes after
          it. The 9rem are the navbar and the margins. */}
      <main className="mx-4 my-8 sm:mx-6 lg:mx-10 lg:flex lg:min-h-[calc(100vh-9rem)] lg:flex-col">
        <PageHeader
          title="Your"
          accent="Itinerary"
          description="See what's planned, one day at a time."
        />

        {!trip ? (
          <section className="mt-6 rounded-3xl bg-white px-6 py-12 text-center shadow-sm">
            <CalendarDays size={40} className="mx-auto text-indigo-600" />

            <h2 className="mt-4 text-xl font-bold text-slate-900">
              Nothing planned yet
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Plan a trip and its daily schedule will show up here.
            </p>

            <Link
              to="/plan-trip"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <Plus size={18} />
              Plan your first trip
            </Link>
          </section>
        ) : (
          <>
            {/* Trip */}
            <section className="mt-6 flex flex-col gap-4 rounded-3xl bg-white px-6 py-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <h2 className="caveat min-w-0 break-words text-3xl font-semibold text-slate-900">
                    {trip.journeyName}
                  </h2>

                  <TripStatusBadge trip={trip} />
                </div>

                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                  <p className="flex items-center gap-2">
                    <MapPin size={16} className="shrink-0 text-indigo-600" />
                    {formatDestination(trip.destination)}
                  </p>

                  <p className="flex items-center gap-2">
                    <CalendarDays
                      size={16}
                      className="shrink-0 text-indigo-600"
                    />
                    {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
                  </p>
                </div>
              </div>

              <div className="flex min-w-0 flex-wrap items-center gap-3">
                {trips.length > 1 && (
                  <select
                    aria-label="Choose a trip"
                    value={trip.id}
                    onChange={(e) =>
                      setSearchParams({ trip: e.target.value, tab })
                    }
                    className="min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-400 sm:max-w-60"
                  >
                    {trips.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.journeyName}
                      </option>
                    ))}
                  </select>
                )}

                <Link
                  to={`/plan-trip/${trip.id}`}
                  className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  <Pencil size={16} />
                  Edit Itinerary
                </Link>
              </div>
            </section>

            {/* Tabs */}
            <div className="mt-4 flex gap-2 self-start rounded-2xl bg-white p-1.5 shadow-sm">
              {tabs.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() =>
                    // Keeps the chosen day
                    setSearchParams((current) => {
                      current.set('trip', trip.id)
                      current.set('tab', value)
                      return current
                    })
                  }
                  aria-pressed={tab === value}
                  className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 py-2.5 text-sm font-semibold transition lg:flex-none ${
                    tab === value
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-600'
                  }`}
                >
                  <Icon size={16} />
                  {label}
                </button>
              ))}
            </div>

            {tab === 'essentials' ? (
              <TripEssentials key={trip.id} trip={trip} />
            ) : (
              <>
                {fixes.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3">
                    <p className="flex min-w-0 items-center gap-3 text-sm text-slate-700">
                      <PlaneTakeoff
                        size={18}
                        className="shrink-0 text-amber-700"
                      />
                      <span>
                        {fixes.length === 1
                          ? "1 plan doesn't"
                          : `${fixes.length} plans don't`}{' '}
                        fit your flights.
                      </span>
                    </p>

                    <button
                      type="button"
                      onClick={() => setIsAdjusting(true)}
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                    >
                      Adjust Plan
                    </button>
                  </div>
                )}

                {/* Days */}
                <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
                  {tripDates.map((date, index) => {
                    const isSelected = date === selectedDate

                    return (
                      <button
                        key={date}
                        type="button"
                        onClick={() =>
                          setSearchParams({ trip: trip.id, date })
                        }
                        aria-pressed={isSelected}
                        className={`shrink-0 rounded-2xl border px-5 py-3 text-center transition ${
                          isSelected
                            ? 'border-indigo-400 bg-indigo-50 text-indigo-600'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200'
                        }`}
                      >
                        <span className="block text-sm font-bold">
                          {date === today ? 'Today' : `Day ${index + 1}`}
                        </span>

                        <span className="mt-0.5 block text-xs">
                          {formatDayDate(date)}
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="mt-2 grid gap-4 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_21rem]">
                  {/* Selected day */}
                  <section className="min-w-0 rounded-3xl bg-white px-6 py-6 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-2xl font-bold text-slate-900">
                          Day {tripDates.indexOf(selectedDate) + 1}
                        </h2>

                        <p className="mt-1 text-sm font-medium text-slate-600">
                          {activities.length}{' '}
                          {activities.length === 1 ? 'Activity' : 'Activities'}
                        </p>
                      </div>

                      {/* Weather */}
                      {dayWeather && <DayWeather weather={dayWeather} />}

                      {weather?.error && (
                        <p className="max-w-48 text-right text-xs text-slate-500">
                          {weather.error}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {bookingButtons.map(({ kind, label, icon: Icon }) => (
                        <button
                          key={kind}
                          type="button"
                          onClick={() => {
                            setIsAdjusting(false)
                            setNewBooking(kind)
                          }}
                          className="flex items-center gap-1.5 rounded-xl border border-indigo-500 px-3 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
                        >
                          <Icon size={16} />
                          {label}
                        </button>
                      ))}
                    </div>

                    {documents?.error && (
                      <p
                        role="alert"
                        className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
                      >
                        Your tickets could not be loaded. {documents.error}
                      </p>
                    )}

                    <div className="mt-2">
                      {activities.length === 0 ? (
                        <p className="py-10 text-center text-sm text-slate-500">
                          Nothing planned for this day yet.
                        </p>
                      ) : (
                        activities.map((activity) => (
                          <Fragment key={activity.id}>
                            {showFreeTime(activity.id)}
                            <ActivityItem activity={activity} isLarge>
                              {documents && !documents.error && (
                                <BookingFiles
                                  activity={activity}
                                  trip={trip}
                                  documents={documents.list}
                                  onUploaded={handleUploaded}
                                />
                              )}
                            </ActivityItem>
                          </Fragment>
                        ))
                      )}

                      {showFreeTime(null)}
                    </div>
                  </section>

                  <TripNotes key={trip.id} tripId={trip.id} />
                </div>

                {newBooking && (
                  <BookingDialog
                    kind={newBooking}
                    trip={trip}
                    date={selectedDate}
                    onUploaded={handleUploaded}
                    // Shows only when something doesn't fit
                    onAdded={() => setIsAdjusting(true)}
                    onClose={() => setNewBooking(null)}
                  />
                )}

                {isAdjusting && !newBooking && fixes.length > 0 && (
                  <AdjustPlanDialog
                    trip={trip}
                    fixes={fixes}
                    onClose={() => setIsAdjusting(false)}
                  />
                )}
              </>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default Itinerary
