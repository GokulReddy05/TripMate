import { useEffect, useState } from 'react'
import { Bell, FileText, ListChecks, Luggage } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchExpiringDocuments } from '../../api/documents'
import { useData } from '../../context/useData'
import { getReminders } from '../../utils/reminders'

const icons = { trip: Luggage, toDo: ListChecks, document: FileText }

// Only shown once the user's data has loaded
const NotificationBell = () => {
  const { trips, profile, today } = useData()
  const [documents, setDocuments] = useState([])
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    if (!profile.notifyDocuments) return

    let isCurrent = true

    fetchExpiringDocuments()
      .then((loaded) => {
        if (isCurrent) setDocuments(loaded)
      })
      .catch(() => {
        // The other reminders still work
      })

    return () => {
      isCurrent = false
    }
  }, [profile.notifyDocuments])

  const reminders = getReminders({ trips, documents, profile, today })

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label={`Notifications (${reminders.length})`}
        className="relative rounded-full p-2 text-slate-600 transition hover:bg-slate-100 hover:text-indigo-600"
      >
        <Bell size={22} />

        {reminders.length > 0 && (
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-x-4 top-20 z-50 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-14 sm:w-80">
          <p className="px-4 py-2 text-sm font-bold text-slate-900">
            Notifications
          </p>

          {reminders.length > 0 ? (
            <ul className="max-h-80 overflow-y-auto">
              {reminders.map(({ id, kind, title, text, to }) => {
                const ReminderIcon = icons[kind]

                return (
                  <li key={id}>
                    <Link
                      to={to}
                      onClick={() => setIsOpen(false)}
                      className="flex gap-3 rounded-xl px-4 py-2.5 hover:bg-slate-50"
                    >
                      <ReminderIcon
                        size={18}
                        className="mt-0.5 shrink-0 text-indigo-600"
                      />
                      <span className="min-w-0">
                        <span className="block break-words text-sm font-semibold text-slate-800">
                          {title}
                        </span>
                        <span className="block break-words text-xs text-slate-500">
                          {text}
                        </span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="px-4 pb-3 text-sm text-slate-500">
              Nothing needs your attention.
            </p>
          )}

          <Link
            to="/settings"
            onClick={() => setIsOpen(false)}
            className="block rounded-xl px-4 py-2.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
          >
            Choose what you're reminded of
          </Link>
        </div>
      )}
    </div>
  )
}

export default NotificationBell
