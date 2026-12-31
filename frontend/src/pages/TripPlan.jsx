import { useEffect, useRef, useState } from 'react'
import {
  CalendarDays,
  Image,
  MapPin,
  Pencil,
} from 'lucide-react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import Navbar from '../components/common/Navbar'
import Footer from '../components/common/Footer'
import TripHeader from '../components/trips/TripHeader'
import DestinationSearch from '../components/trips/DestinationSearch'
import TripDetailsForm from '../components/trips/TripDetailsForm'
import CoverSelector from '../components/trips/CoverSelector'
import ItineraryBuilderForm from '../components/trips/ItineraryBuilderForm'
import TripPreview from '../components/trips/TripPreview'
import TripNotFound from '../components/trips/TripNotFound'
import { askForIdeas, fetchIsAiReady, fetchItineraries } from '../api/ai'
import { toApiDestination } from '../api/trips'
import { useData } from '../context/useData'
import { sortActivities } from '../utils/bookings'
import {
  addMissingDays,
  calculateTripDays,
  fitDaysToTrip,
  formatDate,
} from '../utils/tripDates'
import { formatDestination } from '../utils/tripInfo'

// Same limit as the backend
const MAX_TRIP_DAYS = 90

const TripPlanner = ({ initialTrip, suggestion }) => {
  const navigate = useNavigate()
  const { profile, saveTrip } = useData()

  // Trip-level state
  const [journeyName, setJourneyName] = useState(
    initialTrip?.journeyName ?? ''
  )
  const [travelType, setTravelType] = useState(
    initialTrip?.travelType ?? profile.travelType
  )
  const [cover, setCover] = useState(
    initialTrip?.cover ?? suggestion?.cover ?? null
  )
  const [showItinerary, setShowItinerary] = useState(
    Boolean(initialTrip)
  )
  const [selectedDestination, setSelectedDestination] =
    useState(
      initialTrip?.destination ?? suggestion?.destination ?? null
    )

  const [startDate, setStartDate] = useState(
    initialTrip?.startDate ?? ''
  )
  const [endDate, setEndDate] = useState(
    initialTrip?.endDate ?? ''
  )

  // Itinerary state
  const [days, setDays] = useState(initialTrip?.days ?? [])

  // Feedback shown under the itinerary: { type: 'error' | 'success', text },
  // and undoIds when AI activities can be taken out again
  const [message, setMessage] = useState(null)

  // Set after the first save, so saving again updates the same trip
  const [savedTrip, setSavedTrip] = useState(initialTrip)
  const [isSaving, setIsSaving] = useState(false)

  // AI ideas
  const [isAiReady, setIsAiReady] = useState(false)
  const [isImproving, setIsImproving] = useState(false)
  const [wishes, setWishes] = useState('')
  const [itineraries, setItineraries] = useState([])
  const messageRef = useRef(null)

  useEffect(() => {
    fetchIsAiReady()
      .then(setIsAiReady)
      .catch(() => {
        // The AI buttons stay hidden
      })
    fetchItineraries()
      .then(setItineraries)
      .catch(() => {
        // Earlier ideas are only an extra
      })
  }, [])

  // The AI button can be far from the message, mostly on phones
  useEffect(() => {
    if (message?.scrollTo) {
      messageRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      })
    }
  }, [message])

  function showError(text) {
    setMessage({ type: 'error', text })
  }

  const tripDays = calculateTripDays(
    startDate,
    endDate
  )

  // Opens the itinerary and returns its days, or null if the dates need fixing
  function openItinerary() {
    if (!startDate || !endDate) {
      showError('Choose your start and end dates first.')
      return null
    }

    if (tripDays <= 0) {
      showError('Your end date must be on or after your start date.')
      return null
    }

    if (tripDays > MAX_TRIP_DAYS) {
      showError(`Trips can be up to ${MAX_TRIP_DAYS} days long.`)
      return null
    }

    // Days that no longer fit after the trip was shortened
    const lostActivities = days
      .slice(tripDays)
      .reduce((total, day) => total + day.activities.length, 0)

    if (
      lostActivities > 0 &&
      !window.confirm(
        `Your trip is now ${tripDays} day(s) long. Remove the extra days and their ${lostActivities} activities?`
      )
    ) {
      return null
    }

    const newDays =
      days.length === 0
        ? addMissingDays([], startDate, 1)
        : fitDaysToTrip(days, startDate, tripDays)

    setMessage(null)
    setDays(newDays)
    setShowItinerary(true)

    return newDays
  }

  // Earlier AI answers for this destination and these dates
  const placeName =
    selectedDestination && toApiDestination(selectedDestination).name
  const earlierIdeas = itineraries.filter(
    (itinerary) =>
      itinerary.destination.name === placeName &&
      itinerary.days.some(({ date }) => date >= startDate && date <= endDate)
  )

  // Adds an AI answer around what is already planned, without repeating
  // anything. The trip itself isn't saved yet.
  function addIdeas(itinerary, currentDays) {
    const used = new Set(
      currentDays.flatMap((day) =>
        day.activities.map(({ title }) => title.trim().toLowerCase())
      )
    )
    const newActivities = new Map(
      itinerary.days.map(({ date, activities }) => [
        date,
        activities
          .filter(({ title }) => !used.has(title.trim().toLowerCase()))
          .map((activity) => ({
            ...activity,
            id: crypto.randomUUID(),
            aiItineraryId: itinerary.id,
          })),
      ])
    )
    const undoIds = currentDays.flatMap((day) =>
      (newActivities.get(day.date) ?? []).map(({ id }) => id)
    )

    if (undoIds.length === 0) {
      setMessage({
        type: 'success',
        text: 'These ideas are already in your trip.',
        scrollTo: true,
      })
      return
    }

    setDays((current) =>
      current.map((day) =>
        newActivities.get(day.date)?.length
          ? {
              ...day,
              activities: sortActivities([
                ...day.activities,
                ...newActivities.get(day.date),
              ]),
            }
          : day
      )
    )
    setMessage({
      type: 'success',
      text: `Added ${undoIds.length} AI ${undoIds.length === 1 ? 'idea' : 'ideas'}. AI can be wrong, so check places and opening hours before you go. Save your trip to keep them.`,
      undoIds,
      scrollTo: true,
    })
  }

  function handleAddEarlier(itinerary) {
    const openedDays = openItinerary()

    if (!openedDays) return

    const allDays = addMissingDays(openedDays, startDate, tripDays)

    setDays(allDays)
    addIdeas(itinerary, allDays)
  }

  async function handleImprove() {
    if (!selectedDestination) {
      setMessage({
        type: 'error',
        text: 'Choose a destination first, so the AI knows where you are going.',
        scrollTo: true,
      })
      return
    }

    const openedDays = openItinerary()

    if (!openedDays) return

    const allDays = addMissingDays(openedDays, startDate, tripDays)

    setDays(allDays)
    setIsImproving(true)
    setMessage({
      type: 'success',
      text: 'Finding ideas for your days. This can take up to a minute.',
      scrollTo: true,
    })

    try {
      const itinerary = await askForIdeas({
        destination: selectedDestination,
        travelType,
        wishes,
        days: allDays,
      })

      setItineraries((current) => [itinerary, ...current])
      addIdeas(itinerary, allDays)
    } catch (error) {
      setMessage({ type: 'error', text: error.message, scrollTo: true })
    }

    setIsImproving(false)
  }

  // Takes out only what the AI added
  function handleUndoIdeas() {
    const { undoIds } = message

    setDays((current) =>
      current.map((day) => ({
        ...day,
        activities: day.activities.filter(({ id }) => !undoIds.includes(id)),
      }))
    )
    setMessage(null)
  }

  // Edit trip details
  function handleEditTrip() {
    setMessage(null)
    setShowItinerary(false)
  }

  // Save the trip to the account. Returns null if it could not be saved.
  async function storeTrip() {
    const details = {
      id: savedTrip?.id,
      journeyName: journeyName.trim(),
      travelType,
      destination: selectedDestination,
      startDate,
      endDate,
      cover,
      days,
    }

    setIsSaving(true)
    setMessage(null)

    try {
      const trip = await saveTrip(details)
      setSavedTrip(trip)
      return trip
    } catch (error) {
      // The first detail says exactly what to fix
      showError(
        `Your trip was not saved. ${error.details?.[0]?.message ?? error.message}`
      )
      return null
    } finally {
      setIsSaving(false)
    }
  }

  // Save and keep planning
  async function handleSaveTrip() {
    if (!selectedDestination) {
      showError('Choose a destination before saving. Use Edit Trip Details above.')
      return
    }

    if (!journeyName.trim()) {
      showError('Name your journey before saving. Use Edit Trip Details above.')
      return
    }

    if (await storeTrip()) {
      setMessage({
        type: 'success',
        text: savedTrip ? 'Your changes are saved.' : 'Your trip is saved.',
      })
    }
  }

  // Accept the previewed trip and open it
  async function handleAcceptTrip() {
    const trip = await storeTrip()

    if (trip) {
      navigate(`/trips/${trip.id}`)
    }
  }

  // What is still missing before the trip can be accepted
  function getAcceptHint() {
    if (!selectedDestination) return 'Choose a destination to accept this trip'
    if (!journeyName.trim()) return 'Name your journey to accept this trip'
    if (!showItinerary) return 'Open your itinerary with Add Day to accept this trip'

    return ''
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <Navbar />

      <div className="grid grid-cols-1 items-start gap-6 px-4 py-5 lg:grid-cols-10 lg:px-6">

        {/* Left side */}
        <div className="min-w-0 lg:col-span-7">

          <TripHeader />

          {!showItinerary && (
            <>
              <DestinationSearch
                selectedDestination={selectedDestination}
                setSelectedDestination={setSelectedDestination}
              />

              <TripDetailsForm
                journeyName={journeyName}
                setJourneyName={setJourneyName}
                travelType={travelType}
                setTravelType={setTravelType}
                startDate={startDate}
                setStartDate={setStartDate}
                endDate={endDate}
                setEndDate={setEndDate}
              />

              <CoverSelector
                destination={selectedDestination}
                cover={cover}
                setCover={setCover}
              />
            </>
          )}

          {showItinerary && (
            <section className="mt-2 w-full rounded-2xl bg-white px-5 py-3 shadow-sm">

              <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">

                {/* Destination */}
                <div className="flex items-center gap-3 border-slate-200 lg:border-r lg:pr-5">

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
                    <MapPin
                      size={20}
                      className="text-indigo-600"
                    />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {selectedDestination
                        ? formatDestination(selectedDestination)
                        : 'No Destination Selected'}
                    </p>

                    <button
                      type="button"
                      onClick={handleEditTrip}
                      className="mt-1 cursor-pointer text-xs font-medium text-blue-600"
                    >
                      Change
                    </button>
                  </div>

                </div>

                {/* Dates */}
                <div className="flex items-center gap-3 border-slate-200 lg:border-r lg:px-5">

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
                    <CalendarDays
                      size={20}
                      className="text-indigo-600"
                    />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {formatDate(startDate)} - {formatDate(endDate)}
                    </p>

                    <div className="flex items-center gap-4">

                      <span className="text-xs text-slate-500">
                        {tripDays > 0
                          ? `${tripDays} Days`
                          : ''}
                      </span>

                      <button
                        type="button"
                        onClick={handleEditTrip}
                        className="cursor-pointer text-xs font-medium text-blue-600"
                      >
                        Change
                      </button>

                    </div>
                  </div>

                </div>

                {/* Cover */}
                <div className="flex items-center gap-3 border-slate-200 lg:border-r lg:px-5">

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
                    <Image
                      size={20}
                      className="text-indigo-600"
                    />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {cover ? 'Cover Selected' : 'No Cover Yet'}
                    </p>

                    <button
                      type="button"
                      onClick={handleEditTrip}
                      className="mt-1 cursor-pointer text-xs font-medium text-blue-600"
                    >
                      {cover ? 'Change' : 'Add'}
                    </button>
                  </div>

                </div>

                {/* Edit */}
                <div className="flex items-center gap-3 lg:pl-5">

                  <Pencil
                    size={19}
                    className="text-indigo-600"
                  />

                  <button
                    type="button"
                    onClick={handleEditTrip}
                    className="cursor-pointer text-sm font-medium text-blue-600"
                  >
                    Edit Trip Details
                  </button>

                </div>

              </div>

            </section>
          )}

          <ItineraryBuilderForm
            handleStartItinerary={openItinerary}
            showItinerary={showItinerary}
            tripDays={tripDays}
            days={days}
            setDays={setDays}
            onImprove={isAiReady ? handleImprove : null}
            isImproving={isImproving}
          />

          {/* Feedback */}
          {message && (
            <div
              ref={messageRef}
              role={message.type === 'error' ? 'alert' : 'status'}
              className={`mt-4 rounded-xl px-4 py-3 text-sm font-medium ${
                message.type === 'error'
                  ? 'bg-red-50 text-red-600'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {message.text}

              {message.undoIds && (
                <button
                  type="button"
                  onClick={handleUndoIdeas}
                  className="ml-2 font-semibold underline"
                >
                  Undo
                </button>
              )}
            </div>
          )}

          {/* Save Trip */}
          {showItinerary && (
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={handleSaveTrip}
                disabled={isSaving}
                className="disabled:opacity-60 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                {isSaving ? 'Saving...' : 'Save Trip'}
              </button>
            </div>
          )}

        </div>

        {/* Right side */}
        <div className="min-w-0 lg:col-span-3">

          <TripPreview
            journeyName={journeyName}
            travelType={travelType}
            selectedDestination={selectedDestination}
            startDate={startDate}
            endDate={endDate}
            tripDays={tripDays}
            cover={cover}
            days={days}
            isSaved={Boolean(savedTrip)}
            isSaving={isSaving}
            acceptHint={getAcceptHint()}
            onAccept={handleAcceptTrip}
            wishes={wishes}
            setWishes={setWishes}
            onImprove={isAiReady ? handleImprove : null}
            isImproving={isImproving}
            earlierIdeas={earlierIdeas}
            onAddEarlier={handleAddEarlier}
          />

        </div>

      </div>
      <Footer/>

    </div>
  )
}

// Opens a blank planner, or a saved trip when the URL has its id
const TripPlan = () => {
  const { tripId } = useParams()
  const location = useLocation()
  const { trips } = useData()
  const trip = tripId ? trips.find((item) => item.id === tripId) : null

  if (tripId && !trip) {
    return <TripNotFound />
  }

  // location.state holds the place picked on Explore or Home, if any
  return (
    <TripPlanner
      key={tripId ?? location.key}
      initialTrip={trip}
      suggestion={location.state}
    />
  )
}

export default TripPlan
