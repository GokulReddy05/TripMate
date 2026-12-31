import { Image, Images } from 'lucide-react'
import { useState } from 'react'
import { findPlacePhotos, getTileUrl } from '../../api/photos'
import PhotoCredit from './PhotoCredit'

// `destination` is a GeoJSON feature, or null until one is chosen
const CoverSelector = ({ destination, cover, setCover }) => {
  // { place, photos }, so photos of an earlier destination are never shown
  const [found, setFound] = useState(null)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const { name, country } = destination?.properties ?? {}
  const place = [name, country].filter(Boolean).join(', ')
  const photos = found?.place === place ? found.photos : null

  async function handleFind() {
    setIsLoading(true)
    setError('')

    try {
      const photos = await findPlacePhotos({ name, country })

      setFound({ place, photos })
      if (photos.length > 0) setCover(photos[0])
    } catch (error) {
      setError(error.message)
    }

    setIsLoading(false)
  }

  return (
    <section className="mt-2 w-full rounded-3xl bg-white px-6 py-5 shadow-sm">
      {/* Title */}
      <div className="flex items-center gap-3">
        <Image size={20} className="text-indigo-600" />

        <h1 className="text-xl font-bold text-slate-900">
          Choose a Cover for your Journey
        </h1>
      </div>

      <div className="mt-5 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 px-6 py-5">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          {cover ? (
            <div>
              <img
                src={cover}
                alt="Trip cover"
                className="h-32 w-52 rounded-xl object-cover"
              />
              <PhotoCredit cover={cover} />
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2">
                <Images size={18} className="text-indigo-600" />

                <h2 className="text-sm font-semibold text-slate-800">
                  Real photos of your destination
                </h2>
              </div>

              <p className="mt-1 text-xs text-slate-500">
                {name
                  ? `See photos of ${name} and pick your favourite.`
                  : 'Choose a destination first.'}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleFind}
            disabled={isLoading || !name}
            className="flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Images size={17} />
            {isLoading ? 'Finding photos...' : 'Find Photos'}
          </button>
        </div>

        {photos?.length > 0 && (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((photo, index) => (
              <button
                key={photo}
                type="button"
                onClick={() => setCover(photo)}
                aria-label={`Photo ${index + 1} of ${name}`}
                aria-pressed={photo === cover}
                className={`overflow-hidden rounded-xl border-2 transition ${
                  photo === cover
                    ? 'border-indigo-600'
                    : 'border-transparent hover:border-indigo-200'
                }`}
              >
                <img
                  src={getTileUrl(photo)}
                  alt=""
                  className="h-24 w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        {(error || photos?.length === 0) && (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {error || `No photos of ${name} were found.`}
          </p>
        )}
      </div>
    </section>
  )
}

export default CoverSelector
