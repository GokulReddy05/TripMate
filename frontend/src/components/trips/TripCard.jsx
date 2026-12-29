import { ArrowRight, CalendarDays, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import tripPreview from '../../assets/images/trip-preview.png'
import { calculateTripDays, formatDate } from '../../utils/tripDates'
import { formatDestination, getTripStats } from '../../utils/tripInfo'
import TripStatusBadge from './TripStatusBadge'

const TripCard = ({ trip }) => {
  const stats = getTripStats(trip.days)

  return (
    <Link
      to={`/trips/${trip.id}`}
      className="block rounded-3xl bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
    >
      <img
        src={trip.cover || tripPreview}
        alt=""
        className="h-48 w-full rounded-2xl object-cover"
      />

      <div className="mt-4 flex items-start justify-between gap-3">
        <h2 className="caveat min-w-0 break-words text-2xl font-semibold text-slate-900">
          {trip.journeyName}
        </h2>

        <TripStatusBadge trip={trip} />
      </div>

      <div className="mt-2 flex items-center gap-2">
        <MapPin size={16} className="shrink-0 text-indigo-600" />

        <p className="text-sm font-medium text-slate-700">
          {formatDestination(trip.destination)}
        </p>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <CalendarDays size={16} className="shrink-0 text-indigo-600" />

        <p className="text-sm text-slate-500">
          {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3">
        <p className="text-xs text-slate-600">
          {calculateTripDays(trip.startDate, trip.endDate)} Days •{' '}
          {stats.places} Places • {stats.activities} Activities
        </p>

        <ArrowRight size={16} className="text-indigo-600" />
      </div>
    </Link>
  )
}

export default TripCard
