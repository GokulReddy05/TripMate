import Navbar from '../components/common/Navbar'
import Hero from '../components/home/Hero'
import Features from '../components/home/Features'
import UpcomingTrips from '../components/home/UpcomingTrips'
import TripChecklist from '../components/home/TripChecklist'
import TravelMoods from '../components/home/TravelMoods'
import Footer from '../components/common/Footer'
import { useData } from '../context/useData'
import { getNextTrip } from '../utils/tripInfo'

const Home = () => {
  const { trips, isLoading, error, reload } = useData()
  const nextTrip = getNextTrip(trips)

  return (
    <div>
      <Navbar/>
      <Hero trip={nextTrip} isLoading={isLoading}/>
      <Features/>
      {error && (
        <section role="alert" className="mx-4 my-6 rounded-3xl bg-white px-4 py-8 text-center shadow-sm sm:mx-6 lg:mx-10 lg:px-7">
          <h2 className="text-xl font-semibold text-slate-900">We couldn't load your trips</h2>
          <p className="mt-1 text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-4 text-sm font-medium text-indigo-600 transition hover:text-indigo-800"
          >
            Try Again
          </button>
        </section>
      )}
      {!isLoading && !error && <UpcomingTrips trip={nextTrip}/>}
      {nextTrip && <TripChecklist key={nextTrip.id} trip={nextTrip}/>}
      <TravelMoods/>
      <Footer/>
    </div>
  )
}

export default Home
