import {
  ArrowRight,
  Building2,
  Landmark,
  Leaf,
  Mountain,
  Waves,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { destinations } from '../../data/destinations'

// photoOf: the destination whose photo is used on the tile
const moods = [
  { style: 'Mountains', icon: Mountain, photoOf: 'machu-picchu' },
  { style: 'Beach', icon: Waves, photoOf: 'maldives' },
  { style: 'Culture', icon: Landmark, photoOf: 'agra' },
  { style: 'City', icon: Building2, photoOf: 'dubai' },
  { style: 'Nature', icon: Leaf, photoOf: 'kerala' },
]

const TravelMoods = () => {
  return (
    <section className="mx-4 mt-6 rounded-3xl bg-white px-4 py-5 shadow-sm sm:mx-6 lg:mx-10 lg:px-7">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            What's Your Mood?
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Pick a feeling and we'll show you places to match.
          </p>
        </div>

        <Link
          to="/explore"
          className="flex items-center gap-1 text-sm font-medium text-indigo-600 transition hover:text-indigo-800"
        >
          Explore all places
          <ArrowRight size={16} />
        </Link>
      </div>

      {/* Tiles */}
      <div className="mt-5 flex gap-4 overflow-x-auto [scrollbar-width:none] lg:gap-6">
        {moods.map(({ style, icon, photoOf }) => {
          const MoodIcon = icon
          const photo = destinations.find(
            (destination) => destination.id === photoOf
          ).image

          return (
            <Link
              key={style}
              to={`/explore?style=${style}`}
              className="group relative h-40 w-36 shrink-0 overflow-hidden rounded-2xl sm:w-auto sm:min-w-0 sm:flex-1"
            >
              <img
                src={photo}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />

              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/45 text-white transition group-hover:bg-indigo-900/50">
                <MoodIcon size={26} />

                <span className="caveat mt-1 text-2xl font-semibold">
                  {style}
                </span>
              </div>
            </Link>
          )
        })}
      </div>

    </section>
  )
}

export default TravelMoods
