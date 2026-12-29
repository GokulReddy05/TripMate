import { Link } from 'react-router-dom'
import Navbar from '../common/Navbar'

const TripNotFound = () => {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <section className="mx-4 my-6 rounded-3xl bg-white px-6 py-12 text-center shadow-sm sm:mx-6 lg:mx-10">
        <h1 className="text-xl font-bold text-slate-900">
          We couldn't find this trip
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          It may have been deleted, or belong to a different account.
        </p>

        <Link
          to="/trips"
          className="mt-5 inline-block rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          View all Trips
        </Link>
      </section>
    </div>
  )
}

export default TripNotFound
