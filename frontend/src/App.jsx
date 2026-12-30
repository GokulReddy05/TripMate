import Home from './pages/Home'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import TripPlan from './pages/TripPlan'
import Trips from './pages/Trips'
import TripDetails from './pages/TripDetails'
import Assistant from './pages/Assistant'
import Explore from './pages/Explore'
import Itinerary from './pages/Itinerary'
import Essentials from './pages/Essentials'
import Profile from './pages/Profile'
import Settings from './pages/Settings'
import Login from './pages/Login'
import Signup from './pages/Signup'
import NotFound from './pages/NotFound'
import RequireLogin from './components/account/RequireLogin'
import ScrollToTop from './components/common/ScrollToTop'

const App = () => {
  return (
    <div className='min-h-screen bg-slate-100 overflow-x-hidden max-w-8xl'>
      <BrowserRouter>
        <ScrollToTop/>
        <Routes>
          <Route path='/' element = {<Home/>}/>
          <Route path='/explore' element ={<Explore/>}/>
          <Route element ={<RequireLogin/>}>
            <Route path='/plan-trip' element ={<TripPlan/>}/>
            <Route path='/plan-trip/:tripId' element ={<TripPlan/>}/>
            <Route path='/trips' element ={<Trips/>}/>
            <Route path='/trips/:tripId' element ={<TripDetails/>}/>
            <Route path='/itinerary' element ={<Itinerary/>}/>
            <Route path='/essentials' element ={<Essentials/>}/>
            <Route path='/ai' element ={<Assistant/>}/>
            <Route path='/profile' element ={<Profile/>}/>
            <Route path='/settings' element ={<Settings/>}/>
          </Route>
          <Route path='/login' element ={<Login/>}/>
          <Route path='/signup' element ={<Signup/>}/>
          <Route path='*' element ={<NotFound/>}/>
        </Routes>
      </BrowserRouter>
    </div>
  )
}

export default App
