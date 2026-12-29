import { useEffect, useRef } from 'react'
import { CalendarDays, Clock, Heart, MapPin, Plane, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  formatMonths,
  getFullName,
  toTripDestination,
} from '../../data/destinations'

const DestinationDialog = ({
  destination,
  isFavorite,
  onToggleFavorite,
  onClose,
}) => {
  const dialogRef = useRef(null)

  useEffect(() => {
    if (!dialogRef.current.open) {
      dialogRef.current.showModal()
    }
  }, [])

  const facts = [
    {
      label: 'Best months',
      value: formatMonths(destination.bestMonths),
      icon: CalendarDays,
    },
    {
      label: 'Suggested stay',
      value: `${destination.stay} days`,
      icon: Clock,
    },
  ]

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      // A click on the dialog itself is a click on the backdrop
      onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
      aria-labelledby="destination-title"
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-3xl bg-white shadow-xl backdrop:bg-slate-900/50"
    >
      <div className="relative">
        <img
          src={destination.image}
          alt=""
          className="h-56 w-full object-cover"
        />

        <button
          type="button"
          onClick={() => dialogRef.current.close()}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-full bg-black/40 p-2 text-white transition hover:bg-black/60"
        >
          <X size={20} />
        </button>
      </div>

      <div className="p-6">
        <h2
          id="destination-title"
          className="caveat text-4xl font-semibold text-slate-900"
        >
          {getFullName(destination)}
        </h2>

        <p className="mt-1 flex items-center gap-1 text-sm font-medium text-slate-600">
          <MapPin size={15} className="text-indigo-600" />
          {destination.region} • {destination.style}
        </p>

        <p className="mt-3 text-sm text-slate-600">
          {destination.description}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          {facts.map((fact) => {
            const FactIcon = fact.icon

            return (
              <div key={fact.label} className="rounded-2xl bg-indigo-50 p-4">
                <p className="flex items-center gap-2 text-xs text-slate-500">
                  <FactIcon size={15} className="text-indigo-600" />
                  {fact.label}
                </p>

                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {fact.value}
                </p>
              </div>
            )
          })}
        </div>

        <h3 className="mt-5 text-sm font-semibold text-slate-900">
          Highlights
        </h3>

        <ul className="mt-2 space-y-2 text-sm text-slate-600">
          {destination.highlights.map((highlight) => (
            <li key={highlight} className="flex items-center gap-2">
              <span className="h-2 w-2 shrink-0 rounded-full bg-indigo-600" />
              {highlight}
            </li>
          ))}
        </ul>

        <p className="mt-4 text-xs text-slate-500">
          Months and trip lengths are general guidance. Check local conditions
          before you book.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            to="/plan-trip"
            state={{
              destination: toTripDestination(destination),
              cover: destination.image,
            }}
            className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plane size={16} />
            Plan This Trip
          </Link>

          <button
            type="button"
            onClick={() => onToggleFavorite(destination.id)}
            aria-pressed={isFavorite}
            className="flex items-center gap-2 rounded-xl border border-indigo-500 px-4 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
          >
            <Heart size={16} fill={isFavorite ? 'currentColor' : 'none'} />
            {isFavorite ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>
    </dialog>
  )
}

export default DestinationDialog
