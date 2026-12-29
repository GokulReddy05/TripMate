import { Luggage, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import CopyBrowserTrips from '../components/account/CopyBrowserTrips'
import Footer from '../components/common/Footer'
import Navbar from '../components/common/Navbar'
import PageHeader from '../components/common/PageHeader'
import TripCard from '../components/trips/TripCard'
import { useData } from '../context/useData'
import { sortTrips } from '../utils/tripInfo'

const Trips = () => {
  const trips = sortTrips(useData().trips)

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-4 my-8 sm:mx-6 lg:mx-10">
        <PageHeader
          title="Your"
          accent="Journeys"
          description="Every trip you've planned, all in one place."
        />

        <CopyBrowserTrips />

        {trips.length === 0 ? (
          <section className="mt-6 rounded-3xl bg-white px-6 py-12 text-center shadow-sm">
            <Luggage size={40} className="mx-auto text-indigo-600" />

            <h2 className="mt-4 text-xl font-bold text-slate-900">
              No trips yet
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Plan your first journey and it will show up here.
            </p>

            <Link
              to="/plan-trip"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <Plus size={18} />
              Plan your first trip
            </Link>
          </section>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {trips.map((trip) => (
              <TripCard key={trip.id} trip={trip} />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default Trips
