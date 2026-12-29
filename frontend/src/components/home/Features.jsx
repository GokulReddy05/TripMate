import { Bot, Camera, Map, ShieldCheck } from 'lucide-react'

const Features = () => {
  return (
    <section className="mx-4 my-6 rounded-3xl bg-white shadow-sm sm:mx-6 lg:mx-10">

      {/* Features Section */}
      <div className="grid grid-cols-1 items-stretch sm:grid-cols-2 lg:flex">

        {/* AI Itinerary */}
        <div className="flex flex-1 flex-col items-center px-4 py-8 text-center">

          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
            <Bot size={25} />
          </div>

          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            AI Itinerary
          </h3>

          <p className="mt-1 max-w-32 text-xs leading-5 text-slate-500">
            Personalized Itineraries in seconds.
          </p>

        </div>

        {/* Separator */}
        <div className="hidden lg:block my-auto h-26 w-px shrink-0 bg-slate-300"></div>

        {/* Interactive Maps */}
        <div className="flex flex-1 flex-col items-center px-4 py-8 text-center">

          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Map size={25} />
          </div>

          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            Interactive Maps
          </h3>

          <p className="mt-1 max-w-32 text-xs leading-5 text-slate-500">
            Explore places and get directions easily.
          </p>

        </div>

        {/* Separator */}
        <div className="hidden lg:block my-auto h-26 w-px shrink-0 bg-slate-300"></div>

        {/* Secure & Reliable */}
        <div className="flex flex-1 flex-col items-center px-4 py-8 text-center">

          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <ShieldCheck size={25} />
          </div>

          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            Secure & Reliable
          </h3>

          <p className="mt-1 max-w-32 text-xs leading-5 text-slate-500">
            Your data and bookings are always safe.
          </p>

        </div>

        {/* Separator */}
        <div className="hidden lg:block my-auto h-26 w-px shrink-0 bg-slate-300"></div>

        {/* Travel Memories */}
        <div className="flex flex-1 flex-col items-center px-4 py-8 text-center">

          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-purple-100 text-purple-700">
            <Camera size={25} />
          </div>

          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            Travel Memories
          </h3>

          <p className="mt-1 max-w-32 text-xs leading-5 text-slate-500">
            Capture and organize your memories.
          </p>

        </div>

      </div>

    </section>
  )
}

export default Features