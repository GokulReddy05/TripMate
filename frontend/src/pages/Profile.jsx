import { useState } from 'react'
import {
  CalendarDays,
  Globe,
  Heart,
  Luggage,
  MapPin,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import Footer from '../components/common/Footer'
import Navbar from '../components/common/Navbar'
import PageHeader from '../components/common/PageHeader'
import DestinationCard from '../components/explore/DestinationCard'
import { useAuth } from '../context/useAuth'
import { destinations } from '../data/destinations'
import { saveProfile, useFavorites, useProfile } from '../utils/preferences'
import { calculateTripDays } from '../utils/tripDates'
import { getTripStats } from '../utils/tripInfo'
import { getTrips } from '../utils/tripStorage'

const inputStyle =
  'mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal text-slate-800 outline-none placeholder:text-slate-400 focus:border-indigo-400'

const Profile = () => {
  const savedProfile = useProfile()
  const { user } = useAuth()
  const profile = {
    ...savedProfile,
    name: savedProfile.name || user?.name || 'Traveller',
  }
  const { favorites, toggleFavorite } = useFavorites()
  const [form, setForm] = useState(savedProfile)
  const [message, setMessage] = useState(null)

  const trips = getTrips()
  const countries = new Set(
    trips
      .map((trip) => trip.destination?.properties?.country)
      .filter(Boolean)
  )

  const stats = [
    { label: 'Trips', value: trips.length, icon: Luggage },
    { label: 'Countries', value: countries.size, icon: Globe },
    {
      label: 'Travel Days',
      value: trips.reduce(
        (total, trip) =>
          total + calculateTripDays(trip.startDate, trip.endDate),
        0
      ),
      icon: CalendarDays,
    },
    {
      label: 'Places',
      value: trips.reduce(
        (total, trip) => total + getTripStats(trip.days).places,
        0
      ),
      icon: MapPin,
    },
  ]

  const savedPlaces = destinations.filter((destination) =>
    favorites.includes(destination.id)
  )

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setMessage(null)
  }

  function handleSubmit(e) {
    e.preventDefault()

    const newProfile = {
      name: form.name.trim(),
      homeCity: form.homeCity.trim(),
      about: form.about.trim(),
    }

    if (!newProfile.name) {
      setMessage({ type: 'error', text: 'Enter your name.' })
      return
    }

    try {
      saveProfile(newProfile)
    } catch {
      setMessage({
        type: 'error',
        text: 'Your profile could not be saved in this browser. Please try again.',
      })
      return
    }

    setForm(newProfile)
    setMessage({ type: 'success', text: 'Your profile is saved.' })
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-4 my-8 sm:mx-6 lg:mx-10">
        <PageHeader
          title="Your"
          accent="Profile"
          description="A little about you and the journeys you've planned."
        />

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-3">
          {/* Summary */}
          <section className="min-w-0 rounded-3xl bg-white px-6 py-6 text-center shadow-sm">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-indigo-100 text-4xl font-bold uppercase text-indigo-600">
              {[...profile.name][0]}
            </div>

            <h2 className="caveat mt-4 break-words text-3xl font-semibold text-slate-900">
              {profile.name}
            </h2>

            {profile.homeCity && (
              <p className="mt-1 flex items-center justify-center gap-1 text-sm text-slate-500">
                <MapPin size={15} className="shrink-0 text-indigo-600" />
                {profile.homeCity}
              </p>
            )}

            {profile.about && (
              <p className="mt-3 break-words text-sm leading-6 text-slate-600">
                {profile.about}
              </p>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3">
              {stats.map((stat) => {
                const StatIcon = stat.icon

                return (
                  <div
                    key={stat.label}
                    className="rounded-2xl bg-indigo-50 px-2 py-4"
                  >
                    <StatIcon size={18} className="mx-auto text-indigo-600" />

                    <p className="mt-1 text-lg font-bold text-slate-800">
                      {stat.value}
                    </p>

                    <p className="text-xs text-slate-500">{stat.label}</p>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Edit */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="min-w-0 rounded-3xl bg-white px-6 py-6 shadow-sm lg:col-span-2"
          >
            <h2 className="text-xl font-bold text-slate-900">
              Edit your details
            </h2>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-600">
                Name
                <input
                  name="name"
                  autoComplete="name"
                  maxLength={40}
                  placeholder={profile.name}
                  value={form.name}
                  onChange={handleChange}
                  className={inputStyle}
                />
              </label>

              <label className="text-sm font-semibold text-slate-600">
                Home city
                <input
                  name="homeCity"
                  maxLength={60}
                  placeholder="Where do your trips start?"
                  value={form.homeCity}
                  onChange={handleChange}
                  className={inputStyle}
                />
              </label>

              <label className="text-sm font-semibold text-slate-600 sm:col-span-2">
                About you
                <textarea
                  name="about"
                  rows={4}
                  maxLength={200}
                  placeholder="What kind of traveller are you?"
                  value={form.about}
                  onChange={handleChange}
                  className={`${inputStyle} resize-none`}
                />
              </label>
            </div>

            {message && (
              <p
                role={message.type === 'error' ? 'alert' : 'status'}
                className={`mt-4 rounded-xl px-4 py-3 text-sm font-medium ${
                  message.type === 'error'
                    ? 'bg-red-50 text-red-600'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {message.text}
              </p>
            )}

            <div className="mt-5 flex justify-end">
              <button className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700">
                Save Profile
              </button>
            </div>
          </form>
        </div>

        {/* Saved places */}
        <section className="mt-6 rounded-3xl bg-white px-6 py-5 shadow-sm">
          <h2 className="flex items-center gap-3 text-xl font-bold text-slate-900">
            <Heart size={20} className="text-indigo-600" />
            Saved Places
          </h2>

          {savedPlaces.length > 0 ? (
            <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {savedPlaces.map((destination) => (
                <DestinationCard
                  key={destination.id}
                  destination={destination}
                  to={`/explore?style=Saved&place=${destination.id}`}
                  isFavorite
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-500">
              Nothing saved yet.{' '}
              <Link
                to="/explore"
                className="font-medium text-indigo-600 hover:text-indigo-800"
              >
                Explore places
              </Link>{' '}
              and tap the heart to keep them here.
            </p>
          )}
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default Profile
