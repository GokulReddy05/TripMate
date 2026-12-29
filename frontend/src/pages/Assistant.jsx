import { useEffect, useRef, useState } from 'react'
import { Send, Sparkles, Trash } from 'lucide-react'
import {
  fetchIsAiReady,
  fetchMessages,
  removeMessages,
  sendMessage,
} from '../api/ai'
import ChatMessage from '../components/assistant/ChatMessage'
import ConfirmDialog from '../components/common/ConfirmDialog'
import Footer from '../components/common/Footer'
import Navbar from '../components/common/Navbar'
import PageHeader from '../components/common/PageHeader'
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
    `What is still missing from my ${place} plan?`,
    `Which local food should I try in ${place}?`,
  ]
}

const Assistant = () => {
  const { trips } = useData()
  const chatRef = useRef(null)
  const dialogRef = useRef(null)

  // Null while loading
  const [messages, setMessages] = useState(null)
  const [isReady, setIsReady] = useState(true)
  const [question, setQuestion] = useState('')
  // The question that is waiting for an answer
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')
  const [clearError, setClearError] = useState('')
  const [isClearing, setIsClearing] = useState(false)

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

  // Keep the newest message in view
  useEffect(() => {
    const chat = chatRef.current

    if (chat) chat.scrollTop = chat.scrollHeight
  }, [messages, pending])

  async function ask(text) {
    if (!text || pending) return

    setPending(text)
    setQuestion('')
    setError('')

    try {
      const newMessages = await sendMessage(text)
      setMessages((current) => [...current, ...newMessages])
    } catch (error) {
      setError(error.message)
      // Give the question back, unless the next one is already being typed
      setQuestion((current) => current || text)
    }

    setPending('')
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
      setError('')
      dialogRef.current.close()
    } catch (error) {
      setClearError(`Your chat was not deleted. ${error.message}`)
    }

    setIsClearing(false)
  }

  const isEmpty = messages?.length === 0 && !pending

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-4 my-8 sm:mx-6 lg:mx-10">
        <PageHeader
          title="Your"
          accent="Assistant"
          description="Ask about packing, food, places or the trips you've planned."
        />

        <section className="mt-6 rounded-3xl bg-white px-4 py-5 shadow-sm sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
              <Sparkles size={20} className="text-indigo-600" />
              Travel Chat
            </h2>

            {messages?.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setClearError('')
                  dialogRef.current.showModal()
                }}
                disabled={Boolean(pending)}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
              >
                <Trash size={15} />
                Delete Chat
              </button>
            )}
          </div>

          {/* Messages */}
          <div
            ref={chatRef}
            role="log"
            aria-label="Chat"
            tabIndex={0}
            className="mt-4 h-[50vh] min-h-72 space-y-4 overflow-y-auto rounded-2xl border border-slate-200 p-4"
          >
            {messages === null && (
              <p className="py-10 text-center text-sm text-slate-500">
                Loading your chat...
              </p>
            )}

            {isEmpty && (
              <div className="flex min-h-full flex-col items-center justify-center text-center">
                <Sparkles size={36} className="text-indigo-600" />

                <h3 className="mt-4 text-xl font-bold text-slate-900">
                  {isReady ? 'Where shall we start?' : "AI isn't set up yet"}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {isReady
                    ? 'Ask anything about travel, or try one of these.'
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
              <ChatMessage key={message.id} role={message.role}>
                {message.text}
              </ChatMessage>
            ))}

            {pending && (
              <>
                <ChatMessage role="user">{pending}</ChatMessage>
                <ChatMessage role="assistant">Thinking...</ChatMessage>
              </>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
            >
              {error}
            </p>
          )}

          {/* Question */}
          <form onSubmit={handleSubmit} className="mt-4 flex gap-3">
            <input
              aria-label="Your question"
              placeholder="Ask about your trip"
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

          <p className="mt-3 text-xs text-slate-500">
            AI can be wrong, so check visas, prices and opening hours with an
            official source. Your questions, trip names, places, dates,
            activities and checklists are sent to an AI service (Google Gemini
            or Groq). Google may use them to improve its products. Activity notes are never sent. Please
            don't type passport or card numbers here.
          </p>
        </section>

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
      </main>

      <Footer />
    </div>
  )
}

export default Assistant
