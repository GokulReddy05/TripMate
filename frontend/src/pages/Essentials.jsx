import { useEffect, useRef, useState } from 'react'
import { CalendarDays, Lock, MapPin, Plus } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchDocuments, removeDocument } from '../api/documents'
import ConfirmDialog from '../components/common/ConfirmDialog'
import Footer from '../components/common/Footer'
import Navbar from '../components/common/Navbar'
import PageHeader from '../components/common/PageHeader'
import DocumentCard from '../components/essentials/DocumentCard'
import UploadDialog from '../components/essentials/UploadDialog'
import TripStatusBadge from '../components/trips/TripStatusBadge'
import { useData } from '../context/useData'
import { documentTypes } from '../data/documentTypes'
import { formatDate } from '../utils/tripDates'
import { formatDestination, getNextTrip, sortTrips } from '../utils/tripInfo'

const Essentials = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const deleteDialogRef = useRef(null)
  const [documents, setDocuments] = useState(null)
  const [error, setError] = useState('')
  // The type being added, and the document being deleted
  const [newType, setNewType] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  const trips = sortTrips(useData().trips)
  const trip =
    trips.find((item) => item.id === searchParams.get('trip')) ??
    getNextTrip(trips) ??
    trips[0]

  useEffect(() => {
    fetchDocuments()
      .then(setDocuments)
      .catch((error) => setError(error.message))
  }, [])

  function handleAskDelete(document) {
    setToDelete(document)
    setDeleteError('')
    deleteDialogRef.current.showModal()
  }

  async function handleDelete() {
    setIsDeleting(true)
    setDeleteError('')

    try {
      await removeDocument(toDelete.id)
      setDocuments((current) =>
        current.filter((item) => item.id !== toDelete.id)
      )
      deleteDialogRef.current?.close()
    } catch (error) {
      setDeleteError(`Not deleted. ${error.message}`)
    }

    setIsDeleting(false)
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      {/* On large screens the cards fill the window. The 9rem are the navbar
          and the margins. */}
      <main className="mx-4 my-8 sm:mx-6 lg:mx-10 lg:flex lg:min-h-[calc(100vh-9rem)] lg:flex-col">
        <PageHeader
          title="Your"
          accent="Essentials"
          description="Your passport, visa, tickets and bookings, in one place."
        />

        {/* Trip */}
        <section className="mt-6 flex flex-col gap-4 rounded-3xl bg-white px-6 py-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          {trip ? (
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
                  <CalendarDays size={16} className="shrink-0 text-indigo-600" />
                  {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-600">
              You can save your passport and visa now. Plan a trip to add its
              tickets and bookings.
            </p>
          )}

          {trips.length > 1 && (
            <select
              aria-label="Choose a trip"
              value={trip.id}
              onChange={(e) => setSearchParams({ trip: e.target.value })}
              className="min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-400 sm:max-w-60"
            >
              {trips.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.journeyName}
                </option>
              ))}
            </select>
          )}

          {!trip && (
            <Link
              to="/plan-trip"
              className="flex shrink-0 items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <Plus size={18} />
              Plan your first trip
            </Link>
          )}
        </section>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
          >
            {error}
          </p>
        )}

        {!documents && !error && (
          <p className="py-10 text-center text-sm text-slate-500">
            Loading your documents...
          </p>
        )}

        {documents && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:flex-1 xl:grid-cols-3">
            {documentTypes.map((type) => (
              <DocumentCard
                key={type.value}
                type={type}
                trip={trip}
                documents={documents.filter(
                  (item) =>
                    item.type === type.value &&
                    (type.isForEveryTrip || item.tripId === trip?.id)
                )}
                onAdd={() => setNewType(type)}
                onDelete={handleAskDelete}
              />
            ))}
          </div>
        )}

        <p className="mt-4 flex items-start justify-center gap-2 text-xs text-slate-500">
          <Lock size={14} className="mt-px shrink-0 text-indigo-600" />
          Kept in private storage that only opens for your account. Never sent
          to the AI.
        </p>

        {newType && (
          <UploadDialog
            type={newType}
            trip={trip}
            onAdded={(document) =>
              setDocuments((current) => [...current, document])
            }
            onClose={() => setNewType(null)}
          />
        )}

        <ConfirmDialog
          ref={deleteDialogRef}
          title="Delete this document?"
          cancelLabel="Keep It"
          error={deleteError}
          isBusy={isDeleting}
          onConfirm={handleDelete}
        >
          "{toDelete?.name}" and its file will be removed. This can't be
          undone.
        </ConfirmDialog>
      </main>

      <Footer />
    </div>
  )
}

export default Essentials
