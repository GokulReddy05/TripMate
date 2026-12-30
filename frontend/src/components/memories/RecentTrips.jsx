import { useRef } from 'react'
import { ArrowRight, Image } from 'lucide-react'
import tripPreview from '../../assets/images/trip-preview.png'
import { formatDate } from '../../utils/tripDates'
import { VisitedStamp } from './Stamps'

const RecentTrips = ({ trips, selectedId, onOpen }) => {
  const listRef = useRef(null)

  function handleNext() {
    const list = listRef.current
    const isAtEnd = list.scrollLeft + list.clientWidth >= list.scrollWidth - 8

    list.scrollTo({
      left: isAtEnd ? 0 : list.scrollLeft + 280,
      behavior: 'smooth',
    })
  }

  return (
    <section className="absolute inset-x-4 bottom-8 z-10 rounded-2xl bg-white p-3 shadow-lg">
      <h2 className="px-1 text-sm font-bold text-slate-900">Recent Trips</h2>

      <ul ref={listRef} className="mt-2 flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none]">
        {trips.map(({ id, trip, photos, image, color, country, isVisited }) => (
          <li key={id} className="w-64 shrink-0">
            <button
              type="button"
              onClick={() => onOpen(id)}
              aria-pressed={id === selectedId}
              style={{
                backgroundColor: `${color}0d`,
                borderColor: id === selectedId ? color : `${color}33`,
              }}
              className="flex w-full gap-3 rounded-xl border p-2 text-left transition hover:shadow-md"
            >
              <img
                src={image ?? tripPreview}
                alt=""
                className="h-20 w-16 shrink-0 rounded-lg object-cover"
              />

              <span className="flex min-w-0 flex-1 flex-col">
                {isVisited && (
                  <span className="self-end">
                    <VisitedStamp text={country || 'Visited'} color={color} />
                  </span>
                )}
                <span
                  style={{ color }}
                  className="mt-auto truncate text-sm font-bold"
                >
                  {trip.journeyName}
                </span>
                <span className="truncate text-[11px] text-slate-600">
                  {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
                </span>
                <span className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-600">
                  <Image size={12} style={{ color }} />
                  {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {trips.length > 2 && (
        <button
          type="button"
          onClick={handleNext}
          aria-label="More trips"
          className="absolute -right-2 top-1/2 flex size-9 items-center justify-center rounded-full bg-white text-slate-700 shadow-lg transition hover:text-indigo-600"
        >
          <ArrowRight size={18} />
        </button>
      )}
    </section>
  )
}

export default RecentTrips
