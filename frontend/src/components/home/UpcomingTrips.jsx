import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Circle,
  MapPin,
  Plane,
  Sparkles,
} from 'lucide-react'

import { Link } from 'react-router-dom'
import tripPreview from '../../assets/images/trip-preview.png'
import exploreStamp from '../../assets/images/explore-stamp.png'
import { calculateTripDays, formatDate } from '../../utils/tripDates'
import {
  formatDestination,
  getCountdown,
  getTripStats,
  getTripStatus,
} from '../../utils/tripInfo'
import TripStatusBadge from '../trips/TripStatusBadge'

const UpcomingTrips = ({ trip }) => {
  if (!trip) {
    return (
      <section className="mx-4 my-6 rounded-3xl bg-white px-4 py-8 text-center shadow-sm sm:mx-6 lg:mx-10 lg:px-7">
        <h2 className="text-xl font-semibold text-slate-900">
          No upcoming trips
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Plan a trip to start your countdown.
        </p>

        <Link
          to="/plan-trip"
          className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 transition hover:text-indigo-800"
        >
          Plan a Trip
          <ArrowRight size={16} />
        </Link>
      </section>
    )
  }

  const countdown = getCountdown(trip)
  const stats = getTripStats(trip.days)
  const tripDays = calculateTripDays(trip.startDate, trip.endDate)
  const plannedDays = trip.days.filter(
    (day) => day.activities.length > 0
  ).length

  const quickPlan = [
    {
      label: 'Transport added',
      icon: Plane,
      done: trip.days.some((day) =>
        day.activities.some((activity) => activity.category === 'Transport')
      ),
    },
    { label: 'Places added', icon: MapPin, done: stats.places > 0 },
    {
      label: 'Every day planned',
      icon: CalendarDays,
      done: plannedDays === tripDays,
    },
  ]

  return (
    <section className="mx-4 my-6 rounded-3xl bg-white px-4 py-5 shadow-sm sm:mx-6 lg:mx-10 lg:px-7">

      {/* Header */}
      <div className="flex items-center justify-between">

        <h2 className="text-xl font-semibold text-slate-900">
          {getTripStatus(trip) === 'Ongoing' ? 'Current Trip' : 'Upcoming Trips'}
        </h2>

        <Link
          to="/trips"
          className="flex items-center gap-1 text-sm font-medium text-indigo-600 transition hover:text-indigo-800"
        >
          View all Trips
          <ArrowRight size={16} />
        </Link>

      </div>

      {/* Trip Content */}
      <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-8">

        {/* Trip Image */}
        <div className="w-full shrink-0 lg:w-56">
          <img
            src={trip.cover || tripPreview}
            alt=""
            className="h-48 w-full rounded-2xl object-cover sm:h-52 lg:h-44 lg:w-56"
          />
        </div>

        {/* Trip Information */}
        <div className="min-w-0 flex-1">

          {/* Destination + Status */}
          <div className="flex items-center gap-2">

            <h2 className="text-xl font-semibold text-slate-900">
              {formatDestination(trip.destination)}
            </h2>

            <TripStatusBadge trip={trip} />

          </div>

          {/* Dates */}
          <div className="mt-4 flex items-center gap-2">

            <CalendarDays
              size={18}
              className="shrink-0 text-slate-400"
            />

            <p className="text-sm text-slate-500">
              {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
            </p>

          </div>

          {/* Trip Stats */}
          <p className="mt-3 text-sm text-slate-600">
            {tripDays} Days • {stats.places} Places • {stats.activities} Activities
          </p>

          {/* Journey Note */}
          <div className="mt-5 flex items-center gap-3 rounded-xl bg-indigo-50 px-4 py-3">

            <Sparkles
              size={16}
              className="shrink-0 text-indigo-500"
            />

            <p className="flex-1 text-xs leading-5 text-slate-600">
              {plannedDays} of {tripDays} days have activities planned.
            </p>

          </div>

        </div>

        {/* Quick Plan */}
        <div className="w-full shrink-0 border-t border-slate-200 pt-5 lg:w-56 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">

          <h3 className="text-sm font-semibold text-slate-900">
            Quick Plan
          </h3>

          <div className="mt-4 space-y-3">

            {quickPlan.map((item) => {
              const ItemIcon = item.icon

              return (
                <div key={item.label} className="flex items-center gap-2">
                  <ItemIcon size={16} className="text-indigo-500" />

                  <span className="text-xs text-slate-600">
                    {item.label}
                  </span>

                  {item.done ? (
                    <CheckCircle2
                      size={15}
                      aria-label="Done"
                      className="ml-auto text-emerald-500"
                    />
                  ) : (
                    <Circle
                      size={15}
                      aria-label="Not done"
                      className="ml-auto text-slate-300"
                    />
                  )}
                </div>
              )
            })}

          </div>

        </div>

        {/* Countdown Ticket */}
        <div className="w-full min-w-0 lg:w-80 lg:shrink-0">

          <div className="flex h-44 w-full overflow-hidden rounded-2xl border border-slate-200 bg-amber-50 shadow-sm">

            {/* Countdown */}
            <div className="flex w-1/2 flex-col justify-center px-5">

              <div className="flex items-center gap-1.5">

                <Plane
                  size={14}
                  className="rotate-[-15deg] text-indigo-500"
                />

                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {countdown.label}
                </span>

              </div>

              <div className="mt-2 flex items-end gap-2">

                <span className="text-4xl font-bold leading-none text-slate-900">
                  {countdown.value}
                </span>

                <span className="mb-1 text-xs font-semibold uppercase text-slate-500">
                  {countdown.unit}
                </span>

              </div>

              <Link
                to={`/trips/${trip.id}`}
                className="mt-4 flex w-fit items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                View Trip
                <ArrowRight size={12} />
              </Link>

            </div>

            {/* Divider */}
            <div className="my-5 border-l border-dashed border-slate-300"></div>

            {/* Stamp */}
            <div className="flex flex-1 items-center justify-center">

              <img
                src={exploreStamp}
                alt="Travel stamp"
                className="w-24 rotate-[-8deg] opacity-75"
              />

            </div>

          </div>

        </div>

      </div>

    </section>
  )
}

export default UpcomingTrips