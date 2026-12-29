import { Heart } from 'lucide-react'
import { travelTypes } from '../../data/travelTypes'

const TripDetailsForm = ({journeyName,setJourneyName,travelType, setTravelType, startDate, setStartDate , endDate, setEndDate}) => {

  return (
    <section className="mt-2 w-full rounded-3xl bg-white px-6 py-5 shadow-sm">

      {/* Section Title */}
      <h1 className="text-xl font-bold text-slate-900">
        Tell us about your journey
      </h1>

      {/* Form Fields */}
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-3">

        {/* Journey Name */}
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-600">
            Name Your Journey
          </h3>

          <div className="relative mt-3">
            <input
              type="text"
              placeholder="Amsterdam Getaway"
              maxLength={100}
              value={journeyName}
              onChange={(e) => setJourneyName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 pr-10 text-sm outline-none placeholder:text-slate-400 focus:border-indigo-400"
            />

            <Heart
              size={18}
              strokeWidth={1.8}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-indigo-500"
            />
          </div>
        </div>

        {/* Dates */}
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-600">
            When are you leaving?
          </h3>

          <div className="mt-3 flex min-w-0 gap-2">

            {/* From */}
            <div className="relative min-w-0 flex-1">
              <label className="absolute left-3 top-2 z-10 text-[10px] font-medium text-slate-400">
                From
              </label>

              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="min-w-0 w-full rounded-xl border border-slate-200 px-3 pb-2 pt-6 text-sm text-slate-600 outline-none focus:border-indigo-400"
              />
            </div>

            {/* To */}
            <div className="relative min-w-0 flex-1">
              <label className="absolute left-3 top-2 z-10 text-[10px] font-medium text-slate-400">
                To
              </label>

              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="min-w-0 w-full rounded-xl border border-slate-200 px-3 pb-2 pt-6 text-sm text-slate-600 outline-none focus:border-indigo-400"
              />
            </div>

          </div>
        </div>

        {/* Who's Coming */}
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-600">
            Who's coming?
          </h3>

          <div className="mt-3 grid grid-cols-4 gap-2">

            {travelTypes.map((type) => {
              const Icon = type.icon
              const isSelected = travelType === type.name

              return (
                <button
                  key={type.name}
                  type="button"
                  onClick={() => setTravelType(type.name)}
                  className={`flex min-w-0 flex-col items-center justify-center rounded-xl border px-2 py-2.5 transition ${
                    isSelected
                      ? 'border-indigo-400 bg-indigo-50 text-indigo-600'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon size={17} />

                  <span className="mt-1 text-xs font-medium">
                    {type.name}
                  </span>
                </button>
              )
            })}

          </div>
        </div>

      </div>
    </section>
  )
}

export default TripDetailsForm