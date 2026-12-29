import { useState } from 'react'
import { CalendarDays, Search } from 'lucide-react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import Footer from '../components/common/Footer'
import Navbar from '../components/common/Navbar'
import PageHeader from '../components/common/PageHeader'
import DestinationCard from '../components/explore/DestinationCard'
import DestinationDialog from '../components/explore/DestinationDialog'
import { useFavorites } from '../context/useFavorites'
import { destinations } from '../data/destinations'
import { getToday } from '../utils/tripDates'

const ALL = 'All'
const SAVED = 'Saved'

const styles = [
  ALL,
  ...new Set(destinations.map((destination) => destination.style)),
  SAVED,
]

const regions = [
  ...new Set(destinations.map((destination) => destination.region)),
].sort()

const Explore = () => {
  const { favorites, toggleFavorite } = useFavorites()
  const location = useLocation()

  // Filters live in the page address, so Back and shared links work
  const [searchParams, setSearchParams] = useSearchParams()
  const urlStyle = searchParams.get('style')
  const style = styles.includes(urlStyle) ? urlStyle : ALL
  const urlRegion = searchParams.get('region')
  const region = regions.includes(urlRegion) ? urlRegion : ''
  const goodNow = searchParams.get('season') === 'now'
  const openPlace = destinations.find(
    (destination) => destination.id === searchParams.get('place')
  )

  // The search box keeps its own text so typing stays smooth. It follows the
  // address only when something other than typing changed it, such as Back.
  const urlSearch = searchParams.get('q') ?? ''
  const [searchText, setSearchText] = useState(urlSearch)
  const [lastKey, setLastKey] = useState(location.key)

  if (location.key !== lastKey) {
    setLastKey(location.key)

    if (!location.state?.isTyping) {
      setSearchText(urlSearch)
    }
  }

  function withParam(name, value) {
    // Read the live address: searchParams can lag behind a quick second change
    const params = new URLSearchParams(window.location.search)

    if (searchText.trim()) {
      params.set('q', searchText)
    } else {
      params.delete('q')
    }

    if (value) {
      params.set(name, value)
    } else {
      params.delete(name)
    }

    return params
  }

  function handleSearch(text) {
    setSearchText(text)
    setSearchParams(withParam('q', text), {
      replace: true,
      state: { isTyping: true },
    })
  }

  const thisMonth = Number(getToday().slice(5, 7))
  const monthName = new Date(2000, thisMonth - 1).toLocaleDateString('en-US', {
    month: 'long',
  })

  const query = searchText.trim().toLowerCase()

  const results = destinations.filter((destination) => {
    const matchesStyle =
      style === ALL ||
      (style === SAVED
        ? favorites.includes(destination.id)
        : destination.style === style)

    return (
      matchesStyle &&
      (!region || destination.region === region) &&
      (!goodNow || destination.bestMonths.includes(thisMonth)) &&
      `${destination.name} ${destination.country} ${destination.region}`
        .toLowerCase()
        .includes(query)
    )
  })

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-4 my-8 sm:mx-6 lg:mx-10">
        <PageHeader
          title="Explore"
          accent="The World"
          description="Find a place you love, see when to go, then start planning."
        />

        {/* Filters */}
        <section className="mt-6 rounded-3xl bg-white px-6 py-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                aria-label="Search destinations"
                placeholder="Search by city, country or region"
                value={searchText}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm outline-none placeholder:text-slate-400 focus:border-indigo-400"
              />
            </div>

            <select
              aria-label="Region"
              value={region}
              onChange={(e) =>
                setSearchParams(withParam('region', e.target.value))
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-indigo-400"
            >
              <option value="">All regions</option>

              {regions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {styles.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() =>
                  setSearchParams(withParam('style', name === ALL ? '' : name))
                }
                aria-pressed={style === name}
                className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${
                  style === name
                    ? 'border-indigo-400 bg-indigo-50 text-indigo-600'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-slate-50'
                }`}
              >
                {name}
              </button>
            ))}

            <button
              type="button"
              onClick={() =>
                setSearchParams(withParam('season', goodNow ? '' : 'now'))
              }
              aria-pressed={goodNow}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                goodNow
                  ? 'border-indigo-400 bg-indigo-50 text-indigo-600'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-slate-50'
              }`}
            >
              <CalendarDays size={16} />
              Good in {monthName}
            </button>
          </div>
        </section>

        {results.length > 0 ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {results.map((destination) => (
              <DestinationCard
                key={destination.id}
                destination={destination}
                to={`/explore?${withParam('place', destination.id)}`}
                isFavorite={favorites.includes(destination.id)}
                onToggleFavorite={toggleFavorite}
                showDescription
              />
            ))}
          </div>
        ) : (
          <section className="mt-6 rounded-3xl bg-white px-6 py-12 text-center shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">
              {style === SAVED && favorites.length === 0
                ? 'No saved places yet'
                : 'No matching places here'}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {style === SAVED && favorites.length === 0
                ? 'Tap the heart on a place to save it for later.'
                : 'The trip planner can search for any place in the world.'}
            </p>

            {!(style === SAVED && favorites.length === 0) && (
              <Link
                to="/plan-trip"
                className="mt-5 inline-block rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Search in the planner
              </Link>
            )}
          </section>
        )}

        {openPlace && (
          <DestinationDialog
            key={openPlace.id}
            destination={openPlace}
            isFavorite={favorites.includes(openPlace.id)}
            onToggleFavorite={toggleFavorite}
            onClose={() =>
              setSearchParams(withParam('place', ''), { replace: true })
            }
          />
        )}
      </main>

      <Footer />
    </div>
  )
}

export default Explore
