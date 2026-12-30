import { Plane } from 'lucide-react'

// Decorations only: everything on them is also written next to them

export const VisitedStamp = ({ text = 'Visited', color, className = '' }) => (
  <span
    aria-hidden="true"
    style={{ color }}
    className={`inline-flex max-w-28 -rotate-6 items-center gap-1 rounded-md border-2 border-current bg-white/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide outline-1 outline-offset-1 outline-current ${className}`}
  >
    <Plane size={11} className="shrink-0" />
    <span className="truncate">{text}</span>
  </span>
)

export const Postmark = ({ place, date }) => (
  <span
    aria-hidden="true"
    className="flex size-16 shrink-0 -rotate-6 flex-col items-center justify-center rounded-full border-2 border-slate-600 text-center text-[8px] font-bold uppercase leading-3 text-slate-600 outline-1 -outline-offset-5 outline-slate-400"
  >
    <span className="max-w-11 truncate">{place}</span>
    <Plane size={11} />
    <span>{date}</span>
  </span>
)

export const PostageStamp = ({ image, country }) => (
  <span aria-hidden="true" className="shrink-0 rotate-3 drop-shadow">
    <span className="perforated relative block h-19 w-15 [--hole:6px]">
      <img src={image} alt="" className="h-full w-full object-cover" />
      <span className="absolute inset-x-1 top-1 truncate bg-white/80 px-0.5 text-center text-[7px] font-bold uppercase text-slate-700">
        {country}
      </span>
    </span>
  </span>
)
