import { useEffect, useRef, useState } from 'react'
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
  const listRef = useRef(null)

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
      // The ideas are at the top of the list
      listRef.current.scrollTop = 0
    } catch (error) {
      setError(error.message)
    }

    setIsThinking(false)
  }

  return (
    // On large screens the card is as tall as the day next to it, and the notes
    // scroll inside. Without "absolute", a long list would stretch both.
    <div className="lg:relative lg:min-h-96">
      <section className="flex max-h-96 flex-col rounded-3xl bg-white px-5 py-4 shadow-sm lg:absolute lg:inset-0 lg:max-h-none">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <NotebookPen size={17} className="shrink-0 text-indigo-600" />
            Trip Notes
          </h2>

          {notes && isAiReady && (
            <button
              type="button"
              onClick={handleSuggest}
              disabled={isThinking || isSaving}
              className="flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100 disabled:opacity-60"
            >
              <Sparkles size={13} />
              {isThinking ? 'Thinking...' : 'Suggest with AI'}
            </button>
          )}
        </div>

        {/* "relative" keeps the checkboxes and labels inside the scroll area */}
        <div
          ref={listRef}
          role="region"
          aria-label="Your notes"
          tabIndex={0}
          className="relative mt-2 min-h-0 flex-1 overflow-y-auto pr-1"
        >
          {/* Ideas from the AI */}
          {ideas.length > 0 && (
            <div className="mb-2 rounded-xl border border-indigo-200 bg-indigo-50/40 px-3 py-2">
              <div className="flex items-center justify-between gap-3 text-xs font-semibold">
                <h3 className="text-slate-900">Ideas for this trip</h3>

                <div className="flex shrink-0 gap-3">
                  <button
                    type="button"
                    onClick={() => setIdeas([])}
                    className="font-medium text-slate-500 hover:text-slate-700"
                  >
                    Dismiss
                  </button>

                  <button
                    type="button"
                    onClick={() => handleKeep(ideas)}
                    disabled={isSaving}
                    className="text-indigo-600 disabled:opacity-60"
                  >
                    Add All
                  </button>
                </div>
              </div>

              <ul className="mt-1 divide-y divide-indigo-100">
                {ideas.map((idea) => (
                  <li
                    key={idea.text}
                    className="flex items-start justify-between gap-3 py-1.5 text-xs text-slate-600"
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
            </div>
          )}

          {!notes && !error && (
            <p className="py-2 text-xs text-slate-500">Loading your notes...</p>
          )}

          {notes?.length === 0 && ideas.length === 0 && (
            <p className="py-2 text-xs text-slate-500">
              Write what to do before you go and what to take
              {isAiReady ? ', or ask AI for ideas.' : '.'}
            </p>
          )}

          {/* Notes */}
          {kinds.map(({ value, label }) => {
            const group = notes?.filter((note) => note.kind === value) ?? []

            return (
              group.length > 0 && (
                <div key={value} className="mb-2">
                  <h3 className="text-xs font-semibold text-slate-500">
                    {label}
                  </h3>

                  <ul className="divide-y divide-slate-100">
                    {group.map((note) => (
                      <li key={note.id} className="flex items-start gap-1.5 py-1.5">
                        <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2">
                          <input
                            type="checkbox"
                            checked={note.isDone}
                            onChange={() => handleToggle(note)}
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-indigo-600"
                          />

                          <span
                            className={`min-w-0 break-words text-xs leading-5 ${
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
                          className="shrink-0 rounded-lg p-0.5 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
                        >
                          <X size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            )
          })}
        </div>

        {error && (
          <p
            role="alert"
            className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600"
          >
            {error}
          </p>
        )}

        {/* Add */}
        {notes && (
          <form onSubmit={handleAdd} className="mt-2 flex gap-2">
            <select
              aria-label="Kind of note"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              className="shrink-0 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs text-slate-700 outline-none focus:border-indigo-400"
            >
              {kinds.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            <input
              aria-label="New note"
              placeholder={kind === 'todo' ? 'Book the train' : 'Warm gloves'}
              maxLength={300}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none placeholder:text-slate-400 focus:border-indigo-400"
            />

            <button
              disabled={isSaving || !text.trim()}
              aria-label="Add note"
              className="flex shrink-0 items-center rounded-xl border border-indigo-500 px-2.5 text-indigo-600 transition hover:bg-indigo-50 disabled:opacity-60"
            >
              <Plus size={16} />
            </button>
          </form>
        )}

        {notes && isAiReady && (
          <p className="mt-2 text-[11px] leading-4 text-slate-500">
            AI ideas use your trip plan and checklist, never notes you write
            here. AI can be wrong, so check visa rules officially.
          </p>
        )}
      </section>
    </div>
  )
}

export default TripNotes
