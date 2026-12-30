import { Globe, Image, MapPin, NotebookPen, Plus, Search } from 'lucide-react'

const views = [
  { name: 'All', icon: Globe },
  { name: 'Photos', icon: Image },
  { name: 'Notes', icon: NotebookPen },
  { name: 'Places', icon: MapPin },
]

const MapToolbar = ({
  search,
  onSearch,
  view,
  onView,
  years,
  year,
  onYear,
  canAdd,
  onAdd,
}) => (
  <div className="absolute inset-x-4 top-4 z-10 flex flex-wrap items-center gap-2">
    <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl bg-white px-3 shadow-md lg:max-w-64">
      <Search size={18} className="shrink-0 text-slate-500" />
      <input
        type="search"
        aria-label="Search places or memories"
        placeholder="Search places or memories..."
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        className="w-full min-w-0 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
      />
    </label>

    <div
      role="group"
      aria-label="Show on the map"
      className="order-last flex max-w-full gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-md lg:order-none"
    >
      {views.map(({ name, icon: Icon }) => (
        <button
          key={name}
          type="button"
          onClick={() => onView(name)}
          aria-pressed={view === name}
          className={`flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition ${
            view === name
              ? 'bg-indigo-600 text-white'
              : 'text-slate-700 hover:bg-indigo-50'
          }`}
        >
          <Icon size={16} />
          {name}
        </button>
      ))}
    </div>

    {years.length > 1 && (
      <select
        aria-label="Year"
        value={year}
        onChange={(e) => onYear(e.target.value)}
        className="order-last h-11 rounded-xl bg-white px-3 text-sm font-medium text-slate-700 shadow-md outline-none lg:order-none"
      >
        <option value="">All years</option>
        {years.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
    )}

    {canAdd && (
      <button
        type="button"
        onClick={onAdd}
        className="flex h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-md transition hover:bg-indigo-700 lg:ml-auto"
      >
        <Plus size={18} />
        Add Photos
      </button>
    )}
  </div>
)

export default MapToolbar
