import Navbar from '../components/common/Navbar'
import Hero from '../components/home/Hero'
import Features from '../components/home/Features'
import UpcomingTrips from '../components/home/UpcomingTrips'
import TripChecklist from '../components/home/TripChecklist'
import TravelMoods from '../components/home/TravelMoods'
import Footer from '../components/common/Footer'
import { getNextTrip } from '../utils/tripInfo'
import { getTrips } from '../utils/tripStorage'

const Home = () => {
  const nextTrip = getNextTrip(getTrips())

  return (
    <div>
      <Navbar/>
      <Hero trip={nextTrip}/>
      <Features/>
      <UpcomingTrips trip={nextTrip}/>
      {nextTrip && <TripChecklist key={nextTrip.id} trip={nextTrip}/>}
      <TravelMoods/>
      <Footer/>
    </div>
  )
}

export default Home
