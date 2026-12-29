import {
  CalendarDays,
  Heart,
  MapPin,
  Plane,
  Sparkles,
  SquareArrowUpRight,
  Ticket,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import exploreStamp from '../../assets/images/explore-stamp.png'
import mountainStetch from '../../assets/images/mountain-stectch.png'
import tripPreview from '../../assets/images/trip-preview.png'
import { calculateTripDays, formatDate } from '../../utils/tripDates'
import {
  formatDestination,
  getCountdown,
  getTripStats,
  getTripStatus,
} from '../../utils/tripInfo'

const Hero = ({ trip, isLoading }) => {
  const countdown = trip && getCountdown(trip)
  const stats = getTripStats(trip?.days ?? [])

  return (
    <section className="relative flex flex-col overflow-hidden lg:flex-row lg:items-start lg:justify-between">

      {/* ================= LEFT SIDE ================= */}
      <div className="relative z-10 mt-10 sm:mt-14 lg:mt-20">

        {/* Badge */}
        <div className="ml-4 mt-5 flex w-fit items-center gap-1 rounded-full bg-indigo-100 px-2 py-1 sm:ml-6 lg:ml-10">
          <Sparkles
            size={18}
            className="text-indigo-600"
          />

          <p className="text-xs text-slate-900">
            Your Journey, Our Planning
          </p>
        </div>

        {/* Heading */}
        <div className="ml-4 mt-6 sm:ml-6 lg:ml-10">
          <h1 className="text-4xl font-bold sm:text-5xl">
            Your Journey.
          </h1>

          <h1 className="text-4xl font-bold sm:text-5xl">
            All in{' '}
            <span className="text-indigo-600">
              One
            </span>{' '}
            Place.
          </h1>

          <h2 className="text-2xl italic text-indigo-600 sm:text-3xl">
            Plan. Organize. Remember.
          </h2>
        </div>

        {/* Description */}
        <div className="ml-4 mt-5 sm:ml-6 lg:ml-10">
          <p className="max-w-lg text-sm leading-6 text-slate-600">
            Plan trips with AI, manage itineraries, store
            documents, explore destinations on maps and keep
            your travel memories safe forever.
          </p>
        </div>

        {/* Buttons */}
        <div className="ml-4 mt-5 flex flex-wrap gap-4 sm:ml-6 lg:ml-10">

          <Link
            to="/plan-trip"
            className="flex items-center rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plane
              size={15}
              className="mr-1.5"
            />

            Create a Trip
          </Link>

          <Link
            to="/explore"
            className="flex items-center rounded-lg border bg-white px-4 py-2 font-semibold text-indigo-600 transition hover:bg-slate-100"
          >
            <SquareArrowUpRight
              size={15}
              className="mr-2.5"
            />

            Explore
          </Link>

        </div>

      </div>

      {/* Mountain Sketch */}
      <div className="pointer-events-none absolute bottom-0 left-0 z-0 w-64 opacity-50 mix-blend-multiply sm:w-80 lg:w-96 lg:opacity-60">
        <img
          src={mountainStetch}
          alt=""
          className="w-full"
        />
      </div>

      {/* Travel Stamp */}
      <div className="pointer-events-none absolute left-4 top-[48%] z-0 sm:left-[28%] sm:top-[58%] lg:left-[28%] lg:top-[58%]">
        <img
          src={exploreStamp}
          alt="explore stamp"
          className="w-24 rotate-[-8deg] opacity-70 sm:w-30 sm:opacity-80"
        />
      </div>

      {/* ================= MIDDLE DECORATION ================= */}

      {/* Airplane */}
      <div className="pointer-events-none absolute left-1/2 top-8 z-0 hidden -translate-x-1/2 sm:block lg:left-[43%] lg:top-8 lg:translate-x-0">
        <Plane
          size={38}
          className="rotate-[-20deg] text-sky-500"
        />
      </div>

      {/* Flight Path */}
      <svg
        className="pointer-events-none absolute left-1/2 top-16 z-0 hidden h-64 w-48 -translate-x-1/2 sm:block lg:left-[35%] lg:top-16 lg:h-80 lg:w-64 lg:translate-x-0"
        viewBox="0 0 100 300"
        fill="none"
      >
        <path
          d="M50 0 C10 50, 90 80, 50 130 S10 210, 80 250 S110 280, 170 300"
          stroke="#94a3b8"
          strokeWidth="1.5"
          strokeDasharray="5 6"
        />
      </svg>

      {/* ================= RIGHT SIDE ================= */}
      <div className="relative z-10 mt-10 flex w-full flex-col items-center px-4 sm:mt-12 lg:px-0 lg:mt-4 lg:w-auto lg:-translate-x-15 lg:flex-row lg:items-start">

        {/* ================= UPCOMING TRIP CARD ================= */}
        <div className="mt-5 mb-5 w-full max-w-md rotate-1 rounded-3xl bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:p-5 lg:mr-5 lg:w-md lg:max-w-none lg:rotate-2">

          {/* Header */}
          <div className="flex items-center justify-between">

            <h2 className="caveat mb-4 text-3xl font-semibold">
              {trip && getTripStatus(trip) === 'Ongoing'
                ? 'Current Trip'
                : 'Upcoming Trip'}
            </h2>

            <Heart
              size={23}
              className="text-indigo-600"
            />

          </div>

          {/* Main Image */}
          <div className="relative">

            <img
              src={trip?.cover || tripPreview}
              alt=""
              className="h-72 w-full rounded-2xl object-cover object-center sm:h-80 lg:h-90"
            />

            {trip && (
              <>
            {/* Destination */}
            <div className="absolute bottom-12 left-3 flex max-w-[65%] items-center gap-1 rounded-full bg-black/50 px-3 py-1.5 text-white backdrop-blur-sm">

              <MapPin size={16} className="shrink-0" />

              <p className="truncate text-base font-medium italic sm:text-lg">
                {formatDestination(trip.destination)}
              </p>

            </div>

            {/* Countdown Ticket */}
            <div className="ticket absolute bottom-3 right-3 rotate-2 px-3 py-2 text-center shadow-md sm:px-4 sm:py-3">

              <p className="text-xs font-semibold italic">
                {countdown.label}
              </p>

              <p className="text-3xl font-bold sm:text-4xl">
                {countdown.value}
              </p>

              <p className="text-xs font-semibold italic">
                {countdown.unit}
              </p>

            </div>

            {/* Calendar */}
            <div className="absolute bottom-3 left-3 flex max-w-[70%] items-center gap-1 rounded-full bg-black/50 px-3 py-1.5 text-white backdrop-blur-sm">

              <CalendarDays
                size={16}
                className="shrink-0"
              />

              <p className="truncate text-xs font-medium sm:text-sm">
                {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
              </p>

            </div>
              </>
            )}

          </div>

          {trip ? (
            <>
          {/* ================= TRIP STATS ================= */}
          <div className="mt-3 mr-3 ml-3 flex items-center gap-2 sm:mr-5 sm:ml-5 sm:gap-3">

            {/* Days */}
            <div className="flex flex-1 flex-col items-center gap-0.5">

              <CalendarDays
                size={20}
                className="text-indigo-600"
              />

              <p className="text-xl font-bold">
                {calculateTripDays(trip.startDate, trip.endDate)}
              </p>

              <h3 className="text-xs font-medium text-slate-500">
                Days
              </h3>

            </div>

            {/* Separator */}
            <div className="h-10 w-px shrink-0 bg-slate-300"></div>

            {/* Places */}
            <div className="flex flex-1 flex-col items-center gap-0.5">

              <MapPin
                size={20}
                className="text-indigo-600"
              />

              <p className="text-xl font-bold">
                {stats.places}
              </p>

              <h3 className="text-xs font-medium text-slate-500">
                Places
              </h3>

            </div>

            {/* Separator */}
            <div className="h-10 w-px shrink-0 bg-slate-300"></div>

            {/* Activities */}
            <div className="flex flex-1 flex-col items-center gap-0.5">

              <Ticket
                size={20}
                className="text-indigo-600"
              />

              <p className="text-xl font-bold">
                {stats.activities}
              </p>

              <h3 className="text-xs font-medium text-slate-500">
                Activities
              </h3>

            </div>

          </div>

          {/* Divider */}
          <div className="mt-3 h-px w-full bg-slate-200"></div>

          {/* Adventure Awaits */}
          <div className="mt-3 flex justify-center">

            <h2 className="caveat text-2xl font-semibold tracking-tight text-slate-800 sm:text-3xl">
              Adventure awaits!
            </h2>

          </div>
            </>
          ) : (
            <div className="mt-4 text-center">
              <h3 className="caveat text-3xl font-semibold text-slate-800">
                {isLoading ? 'Finding your next trip...' : 'Where to next?'}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Plan a trip to start your countdown.
              </p>

              <Link
                to="/plan-trip"
                className="mt-4 inline-block rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Plan a Trip
              </Link>
            </div>
          )}

        </div>

        {/* ================= POSTCARDS ================= */}
        <div className="relative mt-5 mr-6 ml-2 hidden h-96 w-60 shrink-0 lg:block">

          {/* PostCard 1 */}
          <div className="absolute left-0 top-0 w-50 rotate-3 rounded-xl bg-white p-2 shadow-sm">

            <img
              src="https://plus.unsplash.com/premium_photo-1661919210043-fd847a58522d?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MXx8UGFyaXN8ZW58MHx8MHx8fDA%3D"
              alt="Paris, France"
              className="h-40 w-full rounded-lg object-cover"
            />

            <div className="h-7"></div>

            {/* Tape */}
            <div className="absolute -top-3 left-1/2 z-10 h-6 w-16 -translate-x-1/2 rotate-2 bg-amber-100/80"></div>

          </div>

          {/* PostCard 2 */}
          <div className="absolute left-4 top-36 w-50 -rotate-2 rounded-xl bg-white p-2 shadow-sm">

            <img
              src="https://images.unsplash.com/photo-1619547582883-a0d38be66a9e?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dmVuaWNlJTIwY2l0eXxlbnwwfHwwfHx8MA%3D%3D"
              alt="Venice, Italy"
              className="h-40 w-full rounded-lg object-cover"
            />

            <div className="h-7"></div>

          </div>

          {/* PostCard 3 */}
          <div className="absolute left-8 top-76 w-50 rotate-4 rounded-xl bg-white p-2 shadow-sm">

            <img
              src="https://images.unsplash.com/photo-1527668752968-14dc70a27c95?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8c3dpc3MlMjBhbHBzfGVufDB8fDB8fHww"
              alt="Switzerland"
              className="h-40 w-full rounded-lg object-cover"
            />

            {/* Caption */}
            <div className="relative mt-1 flex items-center justify-center">

              <p className="caveat text-lg font-semibold text-slate-700">
                Good Times
              </p>

              <Heart
                size={14}
                className="absolute right-2 text-indigo-600"
              />

            </div>

          </div>

        </div>

      </div>

    </section>
  )
}

export default Hero