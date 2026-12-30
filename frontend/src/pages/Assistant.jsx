import { Fragment, useEffect, useRef, useState } from 'react'
import { Send, Sparkles, Trash } from 'lucide-react'
import {
  fetchIsAiReady,
  fetchMessages,
  removeMessages,
  sendMessage,
} from '../api/ai'
import { removeNote } from '../api/notes'
import ChatMessage from '../components/assistant/ChatMessage'
import FlightResults from '../components/assistant/FlightResults'
import HotelResults from '../components/assistant/HotelResults'
import Robot from '../components/assistant/Robot'
import TripChange from '../components/assistant/TripChange'
import ConfirmDialog from '../components/common/ConfirmDialog'
import Navbar from '../components/common/Navbar'
import { useData } from '../context/useData'
import { getNextTrip } from '../utils/tripInfo'

function getSuggestions(trip) {
  if (!trip) {
    return [
      'Where is it warm in January?',
      'How do I pack light for a week?',
      'Plan a relaxed weekend for two. Where should we go?',
    ]
  }

  const { name, country } = trip.destination.properties
  const place = name || country

  return [
    `What should I pack for ${place}?`,
    `Find me a good hotel in ${place}`,
    `Find flights for my ${place} trip`,
    `What is still missing from my ${place} plan?`,
    `Add a good local dinner to day 1 in ${place}`,
  ]
}

const Assistant = () => {
  const { trips, showTrip, saveTrip, saveChecklist, deleteTrip } = useData()
  const chatRef = useRef(null)
  const lastMessageRef = useRef(null)
  const dialogRef = useRef(null)
  const deleteDialogRef = useRef(null)

  // Null while loading
  const [messages, setMessages] = useState(null)
  const [isReady, setIsReady] = useState(true)
  const [question, setQuestion] = useState('')
  // The question that is waiting for an answer
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')
  const [clearError, setClearError] = useState('')
  const [isClearing, setIsClearing] = useState(false)
  // { hotels, flights } by the id of the answer they belong to. They are not
  // saved, because prices soon go out of date.
  const [results, setResults] = useState({})
  // The newest change: { kind, before, trip, noteIds, isBusy, error }
  const [tripChange, setTripChange] = useState(null)

  useEffect(() => {
    Promise.all([fetchIsAiReady(), fetchMessages()])
      .then(([ready, saved]) => {
        setIsReady(ready)
        setMessages(saved)
      })
      .catch((error) => {
        setError(`Your chat could not be loaded. ${error.message}`)
        setMessages([])
      })
  }, [])

  const hasNewResults = !pending && Boolean(results[messages?.at(-1)?.id])

  // Keep the newest message in view. Results are tall, so then the answer goes
  // to the top with the results below it.
  useEffect(() => {
    const chat = chatRef.current
    if (!chat) return

    chat.scrollTop = hasNewResults
      ? lastMessageRef.current.offsetTop - 16
      : chat.scrollHeight
  }, [messages, pending, tripChange, hasNewResults])

  async function ask(text) {
    if (!text || pending || tripChange?.isBusy) return

    setPending(text)
    setQuestion('')
    setError('')

    try {
      const {
        messages: newMessages,
        change,
        hotels,
        flights,
      } = await sendMessage(text)
      setMessages((current) => [...current, ...newMessages])
      setTripChange(change)
      if (hotels || flights) {
        setResults((current) => ({
          ...current,
          [newMessages.at(-1).id]: { hotels, flights },
        }))
      }
      if (change && change.kind !== 'delete') showTrip(change.trip)
    } catch (error) {
      setError(error.message)
      // Give the question back, unless the next one is already being typed
      setQuestion((current) => current || text)
    }

    setPending('')
  }

  // Runs an action on the changed trip, and shows how it went
  async function changeTripAgain(action, newKind, failed) {
    setTripChange((current) => ({ ...current, isBusy: true, error: '' }))

    try {
      await action()
      setTripChange((current) => ({ ...current, isBusy: false, kind: newKind }))
      return true
    } catch (error) {
      setTripChange((current) => ({
        ...current,
        isBusy: false,
        error: `${failed} ${error.message}`,
      }))
      return false
    }
  }

  async function restore({ before, trip, noteIds }) {
    await Promise.all(
      noteIds.map((id) =>
        removeNote(trip.id, id).catch((error) => {
          // Already removed is fine too
          if (error.status !== 404) throw error
        })
      )
    )
    await saveTrip(before)

    const toText = ({ checklist }) =>
      JSON.stringify(checklist.map(({ label, isDone }) => [label, isDone]))

    // The checklist is saved separately from the rest of the trip
    if (toText(before) !== toText(trip)) {
      await saveChecklist(trip, before.checklist)
    }
  }

  function handleUndo() {
    const { kind, trip } = tripChange
    const failed = 'The change was not undone.'

    return kind === 'created'
      ? changeTripAgain(() => deleteTrip(trip.id), 'removed', failed)
      : changeTripAgain(() => restore(tripChange), 'undone', failed)
  }

  async function handleDelete() {
    const isDeleted = await changeTripAgain(
      () => deleteTrip(tripChange.trip.id),
      'removed',
      'The trip was not deleted.'
    )

    if (isDeleted) deleteDialogRef.current.close()
  }

  function handleSubmit(e) {
    e.preventDefault()
    ask(question.trim())
  }

  async function handleClear() {
    setIsClearing(true)
    setClearError('')

    try {
      await removeMessages()
      setMessages([])
      setTripChange(null)
      setError('')
      dialogRef.current.close()
    } catch (error) {
      setClearError(`Your chat was not deleted. ${error.message}`)
    }

    setIsClearing(false)
  }

  const isEmpty = messages?.length === 0 && !pending

  return (
    // The chat fills the window, so this page has no footer
    <div className="flex h-dvh min-h-[30rem] flex-col bg-white">
      <Navbar />

      <main className="flex min-h-0 flex-1 flex-col">
        {/* The robot sits on the line above the chat */}
        <header className="shrink-0 border-b border-slate-200">
          <div className="mx-auto flex max-w-5xl items-end justify-between gap-3 px-4 pt-3 sm:px-6">
            <div className="flex min-w-0 items-end gap-4">
              <Robot isThinking={Boolean(pending)} />

              <h1 className="flex flex-wrap items-center gap-x-2 pb-3 text-2xl font-bold text-slate-900 sm:text-4xl">
                Your
                <span className="caveat text-indigo-500">Assistant</span>
              </h1>
            </div>

            {messages?.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setClearError('')
                  dialogRef.current.showModal()
                }}
                disabled={Boolean(pending)}
                className="mb-3 flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
              >
                <Trash size={15} />
                Delete Chat
              </button>
            )}
          </div>
        </header>

        {/* Messages. "relative" keeps the hidden screen reader labels inside,
            or they would make the page longer than the window. */}
        <div
          ref={chatRef}
          role="log"
          aria-label="Chat"
          tabIndex={0}
          className="relative min-h-0 flex-1 overflow-y-auto"
        >
          <div className="mx-auto flex min-h-full max-w-5xl flex-col gap-4 px-4 py-5 sm:px-6">
            {messages === null && (
              <p className="py-10 text-center text-sm text-slate-500">
                Loading your chat...
              </p>
            )}

            {isEmpty && (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <Sparkles size={36} className="text-indigo-600" />

                <h2 className="mt-4 text-xl font-bold text-slate-900">
                  {isReady ? 'Where shall we start?' : "AI isn't set up yet"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {isReady
                    ? 'Ask about packing, food or places, find flights and hotels, or let me plan and change your trips.'
                    : 'Please come back later.'}
                </p>

                {isReady && (
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    {getSuggestions(getNextTrip(trips)).map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => ask(suggestion)}
                        className="rounded-xl border border-indigo-200 bg-indigo-50/40 px-4 py-2.5 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {messages?.map((message) => (
              <Fragment key={message.id}>
                {/* Set for every message, so it ends up on the last one */}
                <div ref={lastMessageRef}>
                  <ChatMessage role={message.role}>{message.text}</ChatMessage>
                </div>

                {results[message.id]?.flights && (
                  <FlightResults
                    {...results[message.id].flights}
                    onAdded={() => setTripChange(null)}
                  />
                )}
                {results[message.id]?.hotels && (
                  <HotelResults
                    {...results[message.id].hotels}
                    onAdded={() => setTripChange(null)}
                  />
                )}
              </Fragment>
            ))}

            {/* Undo is only safe until the next request, or until something is
                added to a trip */}
            {tripChange && !pending && (
              <TripChange
                kind={tripChange.kind}
                trip={tripChange.trip}
                isBusy={tripChange.isBusy}
                error={tripChange.error}
                onUndo={handleUndo}
                onDelete={() => deleteDialogRef.current.showModal()}
              />
            )}

            {pending && (
              <>
                <ChatMessage role="user">{pending}</ChatMessage>
                <ChatMessage role="assistant">Thinking...</ChatMessage>
              </>
            )}
          </div>
        </div>

        <div className="mx-auto w-full max-w-5xl shrink-0 px-4 pb-3 sm:px-6">
          {error && (
            <p
              role="alert"
              className="mb-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
            >
              {error}
            </p>
          )}

          {/* Question */}
          <form onSubmit={handleSubmit} className="flex gap-3">
            <input
              aria-label="Your question"
              placeholder="Ask a question or change your trip"
              maxLength={1000}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={!isReady}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none placeholder:text-slate-400 focus:border-indigo-400"
            />

            <button
              disabled={!isReady || !question.trim() || Boolean(pending)}
              className="flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={16} />
              Ask
            </button>
          </form>

          <details className="mt-2 text-xs text-slate-500">
            <summary className="cursor-pointer">
              AI can be wrong. Don't type passport or card numbers.{' '}
              <span className="font-medium text-indigo-600">What is sent?</span>
            </summary>

            <p className="mt-1">
              Your questions, home city, trip names, places, dates, activities
              and checklists are sent to an AI service (Google Gemini or Groq).
              Google may use them to improve its products. Notes on your
              activities are never sent. Hotel searches send the place, dates
              and number of guests to trivago. Flight searches send the
              airports, dates and number of travellers to Kiwi.com. Check visas, prices and opening
              hours with an official source.
            </p>
          </details>
        </div>

        <ConfirmDialog
          ref={dialogRef}
          title="Delete this chat?"
          cancelLabel="Keep Chat"
          error={clearError}
          isBusy={isClearing}
          onConfirm={handleClear}
        >
          All your questions and answers will be removed. Your trips stay as
          they are. This can't be undone.
        </ConfirmDialog>

        <ConfirmDialog
          ref={deleteDialogRef}
          title="Delete this trip?"
          cancelLabel="Keep Trip"
          error={tripChange?.error}
          isBusy={tripChange?.isBusy}
          onConfirm={handleDelete}
        >
          {tripChange?.trip.journeyName} with its itinerary and documents will be removed. This
          can't be undone.
        </ConfirmDialog>
      </main>
    </div>
  )
}

export default Assistant
