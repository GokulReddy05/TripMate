import { Heart, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getFullName } from '../../data/destinations'

const DestinationCard = ({
  destination,
  to,
  isFavorite,
  onToggleFavorite,
  showDescription = false,
}) => {
  const { name } = destination

  return (
    <div
      className={`group relative w-full overflow-hidden rounded-2xl ${
        showDescription ? 'h-72' : 'h-60'
      }`}
    >
      <Link
        to={to}
        aria-label={`View ${name}`}
        className="block h-full"
      >
        <img
          src={destination.image}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />

        {/* Keeps the text readable on bright photos */}
        <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-transparent" />

        <div className="absolute inset-x-4 bottom-3 text-white">
          <p className="text-lg font-semibold">
            {getFullName(destination)}
          </p>

          {showDescription && (
            <p className="mt-0.5 text-xs leading-5">
              {destination.description}
            </p>
          )}

          <p className="mt-1 flex items-center gap-1 text-sm font-medium">
            <MapPin size={15} />
            {destination.region} • {destination.style}
          </p>
        </div>
      </Link>

      <button
        type="button"
        onClick={() => onToggleFavorite(destination.id)}
        aria-label={`Save ${name}`}
        aria-pressed={isFavorite}
        className="absolute right-2 top-2 rounded-full bg-black/25 p-2 text-white transition hover:bg-black/45"
      >
        <Heart size={20} fill={isFavorite ? 'currentColor' : 'none'} />
      </button>
    </div>
  )
}

export default DestinationCard
