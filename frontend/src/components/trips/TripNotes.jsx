import { useEffect, useState } from 'react'
import { NotebookPen, Plus, Sparkles, X } from 'lucide-react'
import { fetchIsAiReady } from '../../api/ai'
import {
  askForNotes,
  fetchNotes,
  removeNote,
  sendNoteDone,
  sendNotes,
} from '../../api/notes'
import AiLabel from './AiLabel'

const kinds = [
  { value: 'todo', label: 'To do' },
  { value: 'take', label: 'To take' },
]

// Give it key={trip.id}, so every trip starts with its own notes
const TripNotes = ({ tripId }) => {
  // Null while loading
  const [notes, setNotes] = useState(null)
  const [ideas, setIdeas] = useState([])
  const [isAiReady, setIsAiReady] = useState(false)
  const [text, setText] = useState('')
  const [kind, setKind] = useState('todo')
  const [isSaving, setIsSaving] = useState(false)
  const [isThinking, setIsThinking] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchNotes(tripId)
      .then(setNotes)
      .catch((error) => setError(`Your notes could not be loaded. ${error.message}`))
    fetchIsAiReady()
      .then(setIsAiReady)
      .catch(() => {})
  }, [tripId])

  async function add(newNotes) {
    setIsSaving(true)
    setError('')

    try {
      const saved = await sendNotes(tripId, newNotes)
      setNotes((current) => [...current, ...saved])
      return true
    } catch (error) {
      setError(`Not saved. ${error.message}`)
      return false
    } finally {
      setIsSaving(false)
    }
  }

  async function handleAdd(e) {
    e.preventDefault()

    if (text.trim() && (await add([{ kind, text: text.trim() }]))) setText('')
  }

  async function handleKeep(chosen) {
    const isSaved = await add(
      chosen.map((idea) => ({ ...idea, isFromAi: true }))
    )

    if (isSaved) {
      setIdeas((current) => current.filter((idea) => !chosen.includes(idea)))
    }
  }

  // Shown straight away, and undone if it can't be saved
  async function handleToggle({ id, isDone }) {
    const show = (value) =>
      setNotes((current) =>
        current.map((note) =>
          note.id === id ? { ...note, isDone: value } : note
        )
      )

    setError('')
    show(!isDone)

    try {
      await sendNoteDone(tripId, id, !isDone)
    } catch (error) {
      show(isDone)
      setError(`Not saved. ${error.message}`)
    }
  }

  async function handleRemove({ id }) {
    setError('')

    try {
      await removeNote(tripId, id)
      setNotes((current) => current.filter((note) => note.id !== id))
    } catch (error) {
      setError(`Not removed. ${error.message}`)
    }
  }

  async function handleSuggest() {
    setIsThinking(true)
    setError('')

    try {
      setIdeas(await askForNotes(tripId))
    } catch (error) {
      setError(error.message)
    }

    setIsThinking(false)
  }

  return (
    <section className="rounded-3xl bg-white px-6 py-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
        <NotebookPen size={20} className="shrink-0 text-indigo-600" />
        Trip Notes
      </h2>

      <p className="mt-1 text-xs font-medium text-slate-600">
        What to do before you go, and what to take
      </p>

      {/* Notes */}
      {notes?.length === 0 && (
        <p className="mt-4 text-sm text-slate-500">
          No notes yet. Write your first one
          {isAiReady ? ', or ask AI for ideas.' : '.'}
        </p>
      )}

      {!notes && !error && (
        <p className="mt-4 text-sm text-slate-500">Loading your notes...</p>
      )}

      {kinds.map(({ value, label }) => {
        const group = notes?.filter((note) => note.kind === value) ?? []

        return (
          group.length > 0 && (
            <div key={value} className="mt-4">
              <h3 className="text-xs font-semibold text-slate-700">{label}</h3>

              <ul className="mt-1 divide-y divide-slate-100">
                {group.map((note) => (
                  <li key={note.id} className="flex items-start gap-2 py-2">
                    <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={note.isDone}
                        onChange={() => handleToggle(note)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-600"
                      />

                      <span
                        className={`min-w-0 break-words text-sm ${
                          note.isDone
                            ? 'text-slate-500 line-through'
                            : 'text-slate-700'
                        }`}
                      >
                        {note.text}
                      </span>
                    </label>

                    {note.isFromAi && <AiLabel />}

                    <button
                      type="button"
                      onClick={() => handleRemove(note)}
                      aria-label={`Remove ${note.text}`}
                      className="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
                    >
                      <X size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )
        )
      })}

      {/* Add */}
      {notes && (
        <form onSubmit={handleAdd} className="mt-4">
          <div className="flex gap-2">
            {kinds.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => setKind(value)}
                aria-pressed={kind === value}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  kind === value
                    ? 'border-indigo-400 bg-indigo-50 text-indigo-600'
                    : 'border-slate-200 text-slate-600 hover:border-indigo-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-2 flex gap-2">
            <input
              aria-label="New note"
              placeholder={
                kind === 'todo' ? 'Book the train' : 'Warm gloves'
              }
              maxLength={300}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none placeholder:text-slate-400 focus:border-indigo-400"
            />

            <button
              disabled={isSaving || !text.trim()}
              className="flex shrink-0 items-center gap-1.5 rounded-xl border border-indigo-500 px-4 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 disabled:opacity-60"
            >
              <Plus size={16} />
              Add
            </button>
          </div>
        </form>
      )}

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
        >
          {error}
        </p>
      )}

      {/* Ideas from the AI */}
      {ideas.length > 0 && (
        <div className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Sparkles size={15} className="text-indigo-600" />
              Ideas for this trip
            </h3>

            <button
              type="button"
              onClick={() => handleKeep(ideas)}
              disabled={isSaving}
              className="shrink-0 text-xs font-semibold text-indigo-600 disabled:opacity-60"
            >
              Add All
            </button>
          </div>

          <ul className="mt-1 divide-y divide-indigo-100">
            {ideas.map((idea) => (
              <li
                key={idea.text}
                className="flex items-start justify-between gap-3 py-2 text-xs text-slate-600"
              >
                <span className="min-w-0 break-words">
                  <span className="font-semibold text-slate-700">
                    {kinds.find(({ value }) => value === idea.kind).label}:
                  </span>{' '}
                  {idea.text}
                </span>

                <button
                  type="button"
                  onClick={() => handleKeep([idea])}
                  disabled={isSaving}
                  aria-label={`Add ${idea.text}`}
                  className="shrink-0 font-semibold text-indigo-600 disabled:opacity-60"
                >
                  Add
                </button>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => setIdeas([])}
            className="mt-1 text-xs font-medium text-slate-500 hover:text-slate-700"
          >
            Dismiss
          </button>
        </div>
      )}

      {notes && isAiReady && (
        <>
          <button
            type="button"
            onClick={handleSuggest}
            disabled={isThinking || isSaving}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            <Sparkles size={16} />
            {isThinking ? 'Thinking...' : 'Suggest with AI'}
          </button>

          <p className="mt-2 text-xs text-slate-500">
            Sends your destination, dates, activities, checklist and AI notes
            to an AI service. Notes you write yourself are never sent. AI can
            be wrong, so check visa rules with an official source.
          </p>
        </>
      )}
    </section>
  )
}

export default TripNotes
