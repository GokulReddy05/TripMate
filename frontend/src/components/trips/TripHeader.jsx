import { Heart, Plane } from 'lucide-react'

const TripHeader = () => {
  return (
    <section className="mt-4 flex items-center  px-6">

      {/* Left Side */}
      <div className="flex flex-col items-start">

        {/* Title */}
        <div className="flex flex-wrap items-center">
          <h1 className="text-5xl font-bold text-slate-900">
            Create
          </h1>

          <span className="caveat text-5xl text-indigo-500">
            Your Next Journey
          </span>
        </div>

        {/* Subtitle */}
        <div className="mt-3 flex items-center">
          <p className="text-sm text-slate-600">
            Every journey begins with a dream. Let's make it happen.
          </p>

          <Heart
            size={18}
            strokeWidth={1.5}
            className="ml-2 text-indigo-600"
          />
        </div>

      </div>

      {/* Right Side - Flight Decoration */}
      <div className="relative hidden h-28 w-80 md:block">

        {/* Curved Flight Path */}
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 320 112"
          fill="none"
        >
          <path
            d="M10 80 C70 20, 120 100, 180 55 S250 10, 310 45"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="6 7"
            strokeLinecap="round"
            className="text-indigo-300"
          />
        </svg>

        {/* Airplane */}
        <Plane
          size={30}
          strokeWidth={1.8}
          className="absolute right-0 top-5 rotate-12 text-indigo-600"
        />

      </div>

    </section>
  )
}

export default TripHeader