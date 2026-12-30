import { useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Image,
  MapPin,
  NotebookPen,
  Plus,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import tripPreview from '../../assets/images/trip-preview.png'
import { formatMonth } from '../../utils/memoryInfo'
import { formatDate } from '../../utils/tripDates'
import { PostageStamp, Postmark, VisitedStamp } from './Stamps'

const THUMBNAILS = 4
const arrow =
  'absolute top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-slate-700 shadow-md transition hover:text-indigo-600'

const count = (amount, name) => `${amount} ${name}${amount === 1 ? '' : 's'}`

// One pinned trip. Use its id as the key.
const TripPanel = ({ pinned, onOpenPhoto, onViewAll, onAdd, onClose }) => {
  const { trip, photos, placeName, country, color, isVisited } = pinned
  const [index, setIndex] = useState(0)
  // Photos can be deleted while this is open
  const position = Math.min(index, Math.max(photos.length - 1, 0))
  const photo = photos[position]
  const image = photo?.url ?? pinned.image ?? tripPreview
  const others = photos.filter((item) => item !== photo)
  const move = (step) =>
    setIndex((position + step + photos.length) % photos.length)

  const facts = [
    {
      icon: CalendarDays,
      label: 'Dates',
      value: `${formatDate(trip.startDate)} - ${formatDate(trip.endDate)}`,
    },
    {
      icon: MapPin,
      label: isVisited ? 'Visited Places' : 'Places',
      value: count(pinned.places, 'place'),
    },
    { icon: Image, label: 'Photos', value: count(photos.length, 'photo') },
    { icon: NotebookPen, label: 'Notes', value: count(pinned.notes, 'note') },
    pinned.highlights.length > 0 && {
      icon: Star,
      label: 'Highlights',
      value: pinned.highlights.join(', '),
    },
  ].filter(Boolean)

  return (
    <aside
      aria-label={placeName}
      className="absolute inset-x-2 bottom-2 top-16 z-20 flex flex-col overflow-y-auto rounded-2xl bg-[#fdfaf4] [scrollbar-width:thin] p-5 shadow-xl lg:static lg:m-3 lg:w-96 lg:shrink-0"
    >
      <div className="flex items-start gap-2">
        <MapPin
          size={22}
          fill={color}
          stroke="#fff"
          className="mt-0.5 shrink-0"
        />

        <div className="min-w-0 flex-1">
          <h2 className="break-words text-lg font-bold leading-6 text-slate-900">
            {placeName}
          </h2>
          <p className="caveat break-words text-lg leading-6 text-indigo-600">
            {trip.journeyName}
          </p>
          <p className="text-xs text-slate-600">{formatMonth(trip.startDate)}</p>
        </div>

        {isVisited && (
          <>
            <Postmark
              place={trip.destination?.properties?.name}
              date={formatMonth(trip.startDate)}
            />
            <PostageStamp image={image} country={country} />
          </>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close trip"
          className="-mr-2 -mt-1 shrink-0 rounded-full p-1.5 text-slate-700 transition hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>

      {/* Photo */}
      <div className="relative mt-3 shrink-0 drop-shadow-md">
        <span
          aria-hidden="true"
          className="absolute -left-3 top-1 z-10 h-5 w-14 -rotate-12 bg-amber-200/80"
        />

        <div className="perforated">
          {photo ? (
            <button
              type="button"
              onClick={() => onOpenPhoto(photo.id)}
              aria-label={`Open photo ${position + 1} of ${photos.length}`}
              className="block w-full"
            >
              <img src={image} alt="" className="h-48 w-full object-cover" />
            </button>
          ) : (
            <img src={image} alt="" className="h-48 w-full object-cover" />
          )}
        </div>

        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label="Previous photo"
              className={`left-4 ${arrow}`}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label="Next photo"
              className={`right-4 ${arrow}`}
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}

        {isVisited && (
          <VisitedStamp
            color="#dc2626"
            className="absolute -bottom-1 right-0 px-3 py-1 text-sm"
          />
        )}
      </div>

      {photos.length > 1 && (
        <ul className="mt-3 grid shrink-0 grid-cols-5 gap-2">
          {others.slice(0, THUMBNAILS).map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setIndex(photos.indexOf(item))}
                aria-label={`Show photo ${photos.indexOf(item) + 1}`}
                className="block aspect-square w-full overflow-hidden rounded-lg bg-indigo-50"
              >
                {item.url && (
                  <img
                    src={item.url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                )}
              </button>
            </li>
          ))}

          {others.length > THUMBNAILS && (
            <li>
              <button
                type="button"
                onClick={onViewAll}
                aria-label={`${others.length - THUMBNAILS} more photos`}
                className="flex aspect-square w-full items-center justify-center rounded-lg bg-slate-700 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                +{others.length - THUMBNAILS}
              </button>
            </li>
          )}
        </ul>
      )}

      {/* Summary */}
      <section className="mt-3 rounded-xl border border-dashed border-slate-300 px-3 py-2.5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Sparkles size={15} className="text-indigo-600" />
          Memory Summary
        </h3>
        <p className="mt-1 break-words text-sm text-slate-600">
          {pinned.summary}
        </p>
      </section>

      <dl className="mb-4 mt-3 space-y-2 text-sm">
        {facts.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex gap-3">
            <dt className="flex w-32 shrink-0 items-center gap-2 self-start font-semibold text-slate-800">
              <Icon size={16} className="text-indigo-600" />
              {label}
            </dt>
            <dd className="min-w-0 break-words text-slate-600">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-auto space-y-2">
        <button
          type="button"
          onClick={photos.length > 0 ? onViewAll : onAdd}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-600 px-4 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
        >
          {photos.length > 0 ? <Image size={17} /> : <Plus size={17} />}
          {photos.length > 0 ? 'View All Memories' : 'Add Photos'}
        </button>

        <Link
          to={`/trips/${trip.id}`}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          <CalendarDays size={17} />
          View Trip Details
        </Link>
      </div>
    </aside>
  )
}

export default TripPanel
