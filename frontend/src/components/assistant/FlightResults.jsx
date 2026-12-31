import { ExternalLink } from 'lucide-react'
import { useData } from '../../context/useData'
import { planFoundFlight } from '../../utils/bookings'
import {
  formatDuration,
  formatPrice,
  getGoogleFlightsUrl,
} from '../../utils/flightInfo'
import { formatDate, formatDayDate, formatTime } from '../../utils/tripDates'
import AddToTripButton from './AddToTripButton'
import AirlineLogo from './AirlineLogo'

function getStops({ stops, via }) {
  if (stops === 0) return 'Direct'

  return `${stops} stop${stops === 1 ? '' : 's'} (${via.join(', ')})`
}

// The airlines of both directions, each once
function getAirlines({ outbound, inbound }) {
  const airlines = [...outbound.airlines, ...(inbound?.airlines ?? [])]

  return [...new Map(airlines.map((item) => [item.name, item])).values()]
}

// One direction of a flight, in the local time of each airport
const FlightLeg = ({ leg, label }) => {
  const { timeFormat } = useData().profile
  const { daysLater } = leg
  const toTime = (dateTime) => formatTime(dateTime.slice(11), timeFormat)

  return (
    <div>
      <p className="text-xs font-medium text-indigo-600">
        {label} • {formatDayDate(leg.departure.slice(0, 10))}
      </p>

      <p className="mt-0.5 text-base font-bold text-slate-900">
        {toTime(leg.departure)} - {toTime(leg.arrival)}
        {daysLater !== 0 && (
          <span className="ml-1.5 text-xs font-medium text-amber-700">
            {daysLater > 0 ? '+' : '-'}
            {Math.abs(daysLater)} day{Math.abs(daysLater) === 1 ? '' : 's'}
          </span>
        )}
      </p>

      <p className="text-xs text-slate-500">
        {leg.from.code} to {leg.to.code} • {formatDuration(leg.minutes)}
      </p>
      <p className="text-xs text-slate-500">{getStops(leg)}</p>
    </div>
  )
}

// Shown when the flight search is not answering
const GoogleFlightsLink = ({ search }) => (
  <div className="mt-2 w-full max-w-sm rounded-2xl border border-slate-200 bg-white px-4 py-3">
    <h3 className="text-sm font-bold text-slate-900">
      Look on Google Flights
    </h3>
    <p className="mt-1 text-xs text-slate-500">
      Prices from Kiwi.com are not available right now. Your airports and dates
      are already filled in.
    </p>

    <a
      href={getGoogleFlightsUrl(search)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Open Google Flights (opens in a new tab)"
      className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
    >
      Open Google Flights
      <ExternalLink size={14} />
    </a>
  </div>
)

// Flights under an answer, in a row that scrolls sideways
const FlightResults = ({ search, flights, onAdded }) => {
  const { fromAirport, toAirport, departDate, returnDate, adults, currency } =
    search

  return (
    <section
      aria-label={`Flights from ${fromAirport} to ${toAirport}`}
      className="sm:ml-12"
    >
      <p className="text-xs text-slate-500">
        {fromAirport} to {toAirport}, {formatDate(departDate)}
        {returnDate ? ` - ${formatDate(returnDate)}` : ' (one way)'} • {adults}{' '}
        adult{adults === 1 ? '' : 's'}
      </p>

      {flights.length === 0 && <GoogleFlightsLink search={search} />}

      {flights.length > 0 && (
        <>
          <ul className="mt-2 flex gap-3 overflow-x-auto pb-2">
            {flights.map(({ outbound, inbound, price, checkedBags, url }) => {
              const airlines = getAirlines({ outbound, inbound })
              const names = airlines.map(({ name }) => name).join(', ')

              return (
                <li
                  key={url}
                  className="flex w-60 shrink-0 flex-col rounded-2xl border border-slate-200 bg-white px-4 py-3"
                >
                  <div className="flex min-h-10 items-center gap-2">
                    <div className="flex shrink-0 gap-1">
                      {airlines.slice(0, 3).map(({ code, name }) => (
                        <AirlineLogo key={name} code={code} />
                      ))}
                    </div>

                    <h3 className="line-clamp-2 min-w-0 break-words text-sm font-bold text-slate-900">
                      {names}
                    </h3>
                  </div>

                  <div className="mt-3 space-y-3">
                    <FlightLeg leg={outbound} label="Going" />
                    {inbound && <FlightLeg leg={inbound} label="Return" />}
                  </div>

                  <p className="mt-auto pt-3 text-lg font-bold text-slate-900">
                    {formatPrice(price, currency)}
                  </p>

                  <p className="text-xs text-slate-500">
                    {adults === 1 ? 'for 1 adult' : `in total for ${adults} adults`}
                    {checkedBags === 0 && ', no checked bags'}
                  </p>

                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`View deal with ${names} for ${formatPrice(price, currency)} (opens in a new tab)`}
                    className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                  >
                    View Deal
                    <ExternalLink size={14} />
                  </a>

                  <AddToTripButton
                    name={names}
                    getPlans={() =>
                      planFoundFlight(
                        { outbound, inbound, price },
                        search
                      )
                    }
                    onAdded={onAdded}
                  />
                </li>
              )
            })}
          </ul>

          <p className="mt-1 text-xs text-slate-500">
            Live results from Kiwi.com, in local times. Prices can change, and some
            airlines may be missing.{' '}
            <a
              href={getGoogleFlightsUrl(search)}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-indigo-600 hover:underline"
            >
              Compare on Google Flights
            </a>
          </p>
        </>
      )}
    </section>
  )
}

export default FlightResults
