import { useRef, useState } from 'react'
import { Clock, Download, Trash, UsersRound } from 'lucide-react'
import ConfirmDialog from '../components/common/ConfirmDialog'
import Footer from '../components/common/Footer'
import Navbar from '../components/common/Navbar'
import PageHeader from '../components/common/PageHeader'
import { useData } from '../context/useData'
import { travelTypes } from '../data/travelTypes'
import { getToday } from '../utils/tripDates'
import { removeBrowserData } from '../utils/browserTrips'

const timeFormats = [
  { value: '24h', label: '24-hour (18:30)' },
  { value: '12h', label: '12-hour (6:30 PM)' },
]

const travelTypeOptions = travelTypes.map(({ name }) => ({
  value: name,
  label: name,
}))

const OptionGroup = ({ icon, title, description, options, value, onChange }) => {
  const GroupIcon = icon

  return (
    <fieldset className="mt-6">
      <legend className="flex items-center gap-2 text-sm font-semibold text-slate-800">
        <GroupIcon size={17} className="text-indigo-600" />
        {title}
      </legend>

      <p className="mt-1 text-xs text-slate-500">{description}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={value === option.value}
            className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
              value === option.value
                ? 'border-indigo-400 bg-indigo-50 text-indigo-600'
                : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-slate-50'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

const Settings = () => {
  const { trips, profile, updateProfile, deleteAllData } = useData()
  const dialogRef = useRef(null)
  const [message, setMessage] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  async function handleChange(change) {
    setMessage(null)

    try {
      await updateProfile(change)
      setMessage({ type: 'success', text: 'Your settings are saved.' })
    } catch (error) {
      setMessage({
        type: 'error',
        text: `Your settings were not saved. ${error.message}`,
      })
    }
  }

  function handleDownload() {
    const file = new Blob([JSON.stringify(trips, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')

    link.href = url
    link.download = `tripmate-trips-${getToday()}.json`
    link.click()

    // Give the browser time to start the download
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function handleDeleteAll() {
    setIsDeleting(true)
    setDeleteError('')

    try {
      await deleteAllData()
      removeBrowserData()
    } catch (error) {
      setDeleteError(`Something was not deleted. ${error.message}`)
      setIsDeleting(false)
      return
    }

    setIsDeleting(false)
    dialogRef.current.close()
    setMessage({ type: 'success', text: 'All your data is deleted.' })
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-4 my-8 sm:mx-6 lg:mx-10">
        <PageHeader
          title="Your"
          accent="Settings"
          description="Changes are saved as soon as you make them."
        />

        {message && (
          <p
            role={message.type === 'error' ? 'alert' : 'status'}
            className={`mt-6 rounded-xl px-4 py-3 text-sm font-medium ${
              message.type === 'error'
                ? 'bg-red-50 text-red-600'
                : 'bg-emerald-100 text-emerald-700'
            }`}
          >
            {message.text}
          </p>
        )}

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
          <section className="rounded-3xl bg-white px-6 py-5 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">
              Trip preferences
            </h2>

            <OptionGroup
              icon={UsersRound}
              title="Who do you usually travel with?"
              description="Already selected when you plan a new trip."
              options={travelTypeOptions}
              value={profile.travelType}
              onChange={(travelType) => handleChange({ travelType })}
            />

            <OptionGroup
              icon={Clock}
              title="Time format"
              description="How activity times are shown in your itineraries."
              options={timeFormats}
              value={profile.timeFormat}
              onChange={(timeFormat) => handleChange({ timeFormat })}
            />
          </section>

          <section className="rounded-3xl bg-white px-6 py-5 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">Your data</h2>

            <p className="mt-1 text-sm text-slate-500">
              Your trips, profile and saved places are kept in your account.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleDownload}
                disabled={trips.length === 0}
                className="flex items-center gap-2 rounded-xl border border-indigo-500 px-4 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Download size={16} />
                Download my trips
              </button>

              <button
                type="button"
                onClick={() => {
                  setDeleteError('')
                  dialogRef.current.showModal()
                }}
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-50"
              >
                <Trash size={16} />
                Delete all data
              </button>
            </div>
          </section>
        </div>

        <ConfirmDialog
          ref={dialogRef}
          title="Delete all your data?"
          cancelLabel="Keep Data"
          error={deleteError}
          isBusy={isDeleting}
          onConfirm={handleDeleteAll}
        >
          Your trips, documents, saved places, AI chat, AI ideas, profile details and
          settings will be removed. Your account and name stay. This can't be undone.
        </ConfirmDialog>
      </main>

      <Footer />
    </div>
  )
}

export default Settings
