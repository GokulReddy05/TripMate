import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Pencil,
  Users,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import tripPreview from '../assets/images/trip-preview.png'
import Footer from '../components/common/Footer'
import Navbar from '../components/common/Navbar'
import ActivityItem from '../components/trips/ActivityItem'
import DeleteTripButton from '../components/trips/DeleteTripButton'
import TripNotFound from '../components/trips/TripNotFound'
import PhotoCredit from '../components/trips/PhotoCredit'
import TripStatusBadge from '../components/trips/TripStatusBadge'
import { useData } from '../context/useData'
import { sortActivities } from '../utils/bookings'
import {
  calculateTripDays,
  formatDate,
  formatDayDate,
} from '../utils/tripDates'
import { formatDestination, getTripStats } from '../utils/tripInfo'

const TripDetails = () => {
  const { tripId } = useParams()
  const { trips } = useData()
  const trip = trips.find((item) => item.id === tripId)

  if (!trip) {
    return <TripNotFound />
  }

  const { places, activities } = getTripStats(trip.days)

  const stats = [
    {
      label: 'Days',
      value: calculateTripDays(trip.startDate, trip.endDate),
    },
    { label: 'Places', value: places },
    { label: 'Activities', value: activities },
  ]

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-4 my-6 sm:mx-6 lg:mx-10">
        <Link
          to="/trips"
          className="flex w-fit items-center gap-1 text-sm font-medium text-indigo-600 transition hover:text-indigo-800"
        >
          <ArrowLeft size={16} />
          All Trips
        </Link>

        {/* Trip summary */}
        <section className="mt-4 flex flex-col gap-6 rounded-3xl bg-white p-5 shadow-sm lg:flex-row">
          <div className="shrink-0 lg:w-md">
            <img
              src={trip.cover || tripPreview}
              alt=""
              className="h-64 w-full rounded-2xl object-cover"
            />
            <PhotoCredit cover={trip.cover} />
          </div>

          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-start justify-between gap-4">
              <h1 className="caveat min-w-0 break-words text-4xl font-semibold text-slate-900">
                {trip.journeyName}
              </h1>

              <TripStatusBadge trip={trip} />
            </div>

            <div className="mt-4 space-y-3 text-sm text-slate-700">
              <p className="flex items-center gap-2">
                <MapPin size={17} className="shrink-0 text-indigo-600" />
                {formatDestination(trip.destination)}
              </p>

              <p className="flex items-center gap-2">
                <CalendarDays
                  size={17}
                  className="shrink-0 text-indigo-600"
                />
                {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
              </p>

              <p className="flex items-center gap-2">
                <Users size={17} className="shrink-0 text-indigo-600" />
                {trip.travelType}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-3 divide-x divide-slate-200 rounded-2xl bg-indigo-50 px-2 py-4 text-center">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <p className="text-lg font-bold text-slate-800">
                    {stat.value}
                  </p>

                  <p className="text-xs text-slate-500">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to={`/plan-trip/${trip.id}`}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                <Pencil size={16} />
                Edit Trip
              </Link>

              <DeleteTripButton trip={trip} />
            </div>

          </div>
        </section>

        {/* Itinerary */}
        <section className="mt-6 rounded-3xl bg-white px-6 py-5 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            Your Itinerary
          </h2>

          {trip.days.map((day) => (
            <div
              key={day.id}
              className="mt-5 overflow-hidden rounded-2xl border border-slate-200"
            >
              <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-3">
                <h3 className="rounded-xl bg-blue-50 px-3 py-1.5 text-sm font-bold text-indigo-600">
                  Day {day.day}
                </h3>

                <p className="text-sm text-slate-500">
                  {formatDayDate(day.date)}
                </p>
              </div>

              <div className="px-5 py-2">
                {day.activities.length === 0 && (
                  <p className="py-5 text-center text-xs text-slate-400">
                    No activities yet
                  </p>
                )}

                {sortActivities(day.activities).map((activity) => (
                  <ActivityItem key={activity.id} activity={activity} />
                ))}
              </div>
            </div>
          ))}
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default TripDetails
