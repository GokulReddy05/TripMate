import { BedDouble, ExternalLink, MapPin, Star } from 'lucide-react'
import { planFoundHotel } from '../../utils/bookings'
import { formatDate } from '../../utils/tripDates'
import AddToTripButton from './AddToTripButton'

function countText(amount, word) {
  return `${amount} ${word}${amount === 1 ? '' : 's'}`
}

// Hotels under an answer, in a row that scrolls sideways
const HotelResults = ({ stay, hotels, onAdded }) => {
  return (
    <section aria-label={`Hotels in ${stay.place}`} className="sm:ml-12">
      <p className="text-xs text-slate-500">
        {stay.place}, {formatDate(stay.checkIn)} - {formatDate(stay.checkOut)} •{' '}
        {countText(stay.guests, 'adult')} • {countText(stay.rooms, 'room')}
      </p>

      <ul className="mt-2 flex gap-3 overflow-x-auto pb-2">
        {hotels.map((hotel) => (
          <li
            key={hotel.url}
            className="flex w-60 shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
          >
            <div className="flex h-28 items-center justify-center bg-indigo-50">
              {hotel.image ? (
                <img
                  src={hotel.image}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <BedDouble size={28} className="text-indigo-600" />
              )}
            </div>

            <div className="flex flex-1 flex-col px-4 py-3">
              <h3 className="line-clamp-2 break-words text-sm font-bold text-slate-900">
                {hotel.name}
              </h3>

              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-600">
                {hotel.rating && (
                  <>
                    <Star size={13} className="fill-amber-400 text-amber-400" />
                    <span className="font-semibold">{hotel.rating}</span>
                    {hotel.reviews && <span>({hotel.reviews} reviews)</span>}
                  </>
                )}
                {hotel.stars > 0 && (
                  <span>
                    {hotel.rating && '• '}
                    {hotel.stars}-star
                  </span>
                )}
              </p>

              {hotel.distance && (
                <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-500">
                  <MapPin size={13} className="mt-px shrink-0 text-indigo-600" />
                  {hotel.distance}
                </p>
              )}

              {(hotel.hasFreeCancellation || hotel.hasBreakfast) && (
                <p className="mt-1 text-xs font-medium text-green-700">
                  {[
                    hotel.hasFreeCancellation && 'Free cancellation',
                    hotel.hasBreakfast && 'Breakfast included',
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </p>
              )}

              <p className="mt-auto pt-3 text-lg font-bold text-slate-900">
                {hotel.pricePerNight}
                <span className="text-xs font-medium text-slate-500">
                  {' '}
                  / night
                </span>
              </p>

              <p className="text-xs text-slate-500">
                {hotel.pricePerStay && `${hotel.pricePerStay} in total, `}
                on {hotel.site}
              </p>

              <a
                href={hotel.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`View deal for ${hotel.name} (opens in a new tab)`}
                className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                View Deal
                <ExternalLink size={14} />
              </a>

              <AddToTripButton
                name={hotel.name}
                getPlans={() =>
                  planFoundHotel(hotel, stay)
                }
                onAdded={onAdded}
              />
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-1 text-xs text-slate-500">
        Live results from trivago. Prices and rooms can change, so check them
        before you book.
      </p>
    </section>
  )
}

export default HotelResults
