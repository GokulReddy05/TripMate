// 750 minutes as '12h 30m'
export function formatDuration(minutes) {
  const rest = minutes % 60

  return [
    minutes >= 60 && `${Math.floor(minutes / 60)}h`,
    rest > 0 && `${rest}m`,
  ]
    .filter(Boolean)
    .join(' ')
}

export function formatPrice(price, currency) {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(price)
}

// The same search on Google Flights, to compare prices
export function getGoogleFlightsUrl(search) {
  const { fromAirport, toAirport, departDate, returnDate } = search
  const dates = returnDate ? `through ${returnDate}` : 'one way'
  const params = new URLSearchParams({
    q: `Flights from ${fromAirport} to ${toAirport} on ${departDate} ${dates}`,
  })

  return `https://www.google.com/travel/flights?${params}`
}
