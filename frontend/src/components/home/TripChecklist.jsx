import { useState } from 'react'
import { ListChecks, Plus, X } from 'lucide-react'
import { useChecklist } from '../../utils/checklists'

const TripChecklist = ({ trip }) => {
  const { items, saveItems } = useChecklist(trip.id)
  const [newItem, setNewItem] = useState('')
  const [saveFailed, setSaveFailed] = useState(false)

  const doneCount = items.filter((item) => item.done).length
  const progress = items.length
    ? Math.round((doneCount / items.length) * 100)
    : 0

  function update(newItems) {
    try {
      saveItems(newItems)
      setSaveFailed(false)
      return true
    } catch {
      setSaveFailed(true)
      return false
    }
  }

  function handleToggle(id) {
    update(
      items.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      )
    )
  }

  function handleAdd(e) {
    e.preventDefault()

    const label = newItem.trim()

    if (
      label &&
      update([...items, { id: crypto.randomUUID(), label, done: false }])
    ) {
      setNewItem('')
    }
  }

  return (
    <section className="mx-4 my-6 rounded-3xl bg-white px-4 py-5 shadow-sm sm:mx-6 lg:mx-10 lg:px-7">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-xl font-semibold text-slate-900">
            <ListChecks size={20} className="text-indigo-600" />
            Get Trip Ready
          </h2>

          <p className="mt-1 break-words text-sm text-slate-500">
            Your checklist for {trip.journeyName}
          </p>
        </div>

        <p className="text-sm font-medium text-slate-600">
          {items.length > 0 && doneCount === items.length
            ? "You're all set!"
            : `${doneCount} of ${items.length} done`}
        </p>
      </div>

      <div
        role="progressbar"
        aria-label="Trip preparation"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-4 h-2 overflow-hidden rounded-full bg-indigo-50"
      >
        <div
          className="h-full rounded-full bg-indigo-600 transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Items */}
      {items.length > 0 ? (
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li
              key={item.id}
              className={`flex items-center gap-2 rounded-xl border px-4 transition ${
                item.done
                  ? 'border-indigo-200 bg-indigo-50'
                  : 'border-slate-200 bg-white hover:border-indigo-200'
              }`}
            >
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-3">
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => handleToggle(item.id)}
                  className="h-4 w-4 shrink-0 accent-indigo-600"
                />

                <span
                  className={`min-w-0 break-words text-sm font-medium ${
                    item.done
                      ? 'text-slate-500 line-through'
                      : 'text-slate-700'
                  }`}
                >
                  {item.label}
                </span>
              </label>

              <button
                type="button"
                onClick={() =>
                  update(items.filter((other) => other.id !== item.id))
                }
                aria-label={`Remove ${item.label}`}
                className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
              >
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-sm text-slate-500">
          Your list is empty. Add the first thing to get ready.
        </p>
      )}

      {/* Add */}
      <form onSubmit={handleAdd} className="mt-4 flex gap-3">
        <input
          aria-label="New checklist item"
          placeholder="Add something else, like a power adapter"
          maxLength={60}
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none placeholder:text-slate-400 focus:border-indigo-400"
        />

        <button className="flex shrink-0 items-center gap-2 rounded-xl border border-indigo-500 px-4 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50">
          <Plus size={16} />
          Add
        </button>
      </form>

      {saveFailed && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
        >
          Your checklist could not be saved in this browser. Please try again.
        </p>
      )}

    </section>
  )
}

export default TripChecklist
