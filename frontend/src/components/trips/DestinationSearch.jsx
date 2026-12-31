import { MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { searchPlaces } from '../../api/places'

const DestinationSearch = ({
  setSelectedDestination,
  selectedDestination,
}) => {
  const [searchText, setSearchText] = useState(
    selectedDestination?.properties.name ?? ''
  )
  const [suggestions, setSuggestions] = useState([])
  const [error, setError] = useState('')

  const handleSelectDestination = (suggestion) => {
    setSelectedDestination(suggestion)
    setSearchText(suggestion.properties.name || '')
    setSuggestions([])
  }

  const handleSearchChange = (text) => {
    setSearchText(text)
    setError('')

    if (!text.trim()) {
      setSuggestions([])
    }
  }

  useEffect(() => {
    // Nothing to search for, or already chosen
    if (
      !searchText.trim() ||
      searchText === selectedDestination?.properties.name
    ) {
      return
    }

    // Cancelled on the next keystroke, so old results can't replace new ones
    const controller = new AbortController()

    const fetchDestinations = async () => {
      try {
        const places = await searchPlaces(searchText, controller.signal)

        if (!controller.signal.aborted) {
          setSuggestions(places)
        }
      } catch {
        if (!controller.signal.aborted) {
          setSuggestions([])
          setError('The place search is not answering. Please try again later.')
        }
      }
    }

    const timer = setTimeout(fetchDestinations, 500)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [searchText, selectedDestination])

  return (
    <section className="w-full rounded-3xl bg-white px-6 py-5 shadow-sm">

      {/* Search Header */}
      <div className="flex items-center justify-between">

        {/* Left Content */}
        <div className="flex flex-1 flex-col items-start">

          {/* Title */}
          <div className="flex items-center gap-3">
            <MapPin
              size={20}
              className="text-indigo-600"
            />

            <h1 className="text-xl font-bold text-slate-900">
              Where to?
            </h1>
          </div>

          {/* Description */}
          <p className="ml-7 mt-1 text-sm text-slate-500">
            Search for a destination to start creating your memories
          </p>

          {/* Search Area */}
          <div className="relative ml-7 mt-4 w-[calc(100%-1.75rem)] max-w-96">

            {/* Search Input */}
            <input
              type="text"
              placeholder="Search for your dream city.."
              value={searchText}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none placeholder:text-slate-400 focus:border-indigo-400"
            />

            {error && (
              <p role="alert" className="mt-2 text-xs text-red-600">
                {error}
              </p>
            )}

            {/* Suggestions */}
            {suggestions.length > 0 && (
              <div className="absolute left-0 top-full z-50 mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">

                {suggestions.map((suggestion, index) => (
                  <div
                    key={`${suggestion.properties.osm_id}-${index}`}
                    onClick={() => handleSelectDestination(suggestion)}
                    className="flex cursor-pointer items-start gap-3 px-4 py-3 transition hover:bg-slate-50"
                  >
                    <MapPin
                      size={17}
                      className="mt-0.5 shrink-0 text-indigo-500"
                    />

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">
                        {suggestion.properties.name || 'Unknown place'}
                      </p>

                      <p className="truncate text-xs text-slate-500">
                        {[
                          suggestion.properties.city,
                          suggestion.properties.state,
                          suggestion.properties.country,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    </div>
                  </div>
                ))}

              </div>
            )}

          </div>

        </div>

        {/* Temporary Destination Image */}
        <img
          src="https://images.unsplash.com/photo-1534351590666-13e3e96b5017?w=600&auto=format&fit=crop&q=60"
          alt="Amsterdam"
          className="hidden h-32 w-52 rounded-2xl object-cover lg:block"
        />

      </div>

    </section>
  )
}

export default DestinationSearch