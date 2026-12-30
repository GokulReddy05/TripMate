import { useState } from 'react'
import {
  BellDotIcon,
  ChevronDown,
  Luggage,
  Menu,
  Plus,
  User,
  X,
} from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { useData } from '../../context/useData'

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/explore', label: 'Explore' },
  { to: '/itinerary', label: 'Itinerary' },
  { to: '/essentials', label: 'Essentials' },
  { to: '/ai', label: 'AI Assistant' },
  { to: '/trips', label: 'Trips' },
]

const Navbar = () => {
  const { user, isLoading, logOut } = useAuth()
  const { profile } = useData()
  const navigate = useNavigate()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  async function handleLogout() {
    setIsLoggingOut(true)
    setLogoutError('')

    try {
      await logOut()
      setIsProfileOpen(false)
      navigate('/')
    } catch {
      setLogoutError('Could not log out. Please try again.')
    }

    setIsLoggingOut(false)
  }

  return (
    <nav className="relative flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-8">

      {/* Logo */}
      <Link to="/" className="flex items-center">
        <Luggage
          size={45}
          strokeWidth={2}
          className="text-indigo-600"
        />

        <div className="ml-3">
          <h1 className="whitespace-nowrap text-2xl font-bold text-slate-900">
            Trip<span className="text-indigo-600">Mate</span>
          </h1>

          <p className="hidden text-xs text-slate-500 sm:block lg:hidden xl:block">
            Plan, Organize, Remember.
          </p>
        </div>
      </Link>


      {/* Navigation */}
      <div className="hidden items-center gap-5 whitespace-nowrap lg:flex xl:gap-8">
        {navLinks.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) =>
              isActive
                ? 'border-b-2 border-indigo-600 py-7 text-sm font-semibold text-indigo-600'
                : 'py-7 text-sm font-medium text-slate-700 transition hover:text-indigo-600'
            }
          >
            {link.label}
          </NavLink>
        ))}
      </div>


      {/* Actions */}
      <div className="flex items-center gap-2 whitespace-nowrap xl:gap-5">

        {/* Notification */}
        <button
          className="relative rounded-full p-2 text-slate-600 transition hover:bg-slate-100 hover:text-indigo-600"
          aria-label="Notifications"
        >
          <BellDotIcon size={22} />

          {/* Notification dot */}
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
        </button>


        {/* Profile */}
        <div className="relative">

          <button
            aria-label="Account menu"
            aria-expanded={isProfileOpen}
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-slate-100"
          >

            {/* Temporary avatar */}
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
              <User size={19} />
            </div>

            {user && (
              <span className="hidden max-w-32 truncate text-sm font-medium text-slate-700 sm:inline">
                {profile?.name ?? user.name}
              </span>
            )}

            <ChevronDown
              size={16}
              className={`text-slate-500 transition-transform ${
                isProfileOpen ? 'rotate-180' : ''
              }`}
            />

          </button>


          {/* Profile dropdown */}
          {isProfileOpen && (
            <div className="absolute right-0 top-14 z-50 w-44 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">

              <Link
                to="/profile"
                onClick={() => setIsProfileOpen(false)}
                className="block rounded-xl px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
              >
                Profile
              </Link>

              <Link
                to="/settings"
                onClick={() => setIsProfileOpen(false)}
                className="block rounded-xl px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
              >
                Settings
              </Link>

              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="w-full rounded-xl px-4 py-2.5 text-left text-sm text-red-500 hover:bg-red-50 disabled:opacity-60"
                >
                  {isLoggingOut ? 'Logging out...' : 'Logout'}
                </button>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setIsProfileOpen(false)}
                    className="block rounded-xl px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    Log In
                  </Link>

                  <Link
                    to="/signup"
                    onClick={() => setIsProfileOpen(false)}
                    className="block rounded-xl px-4 py-2.5 text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
                  >
                    Sign Up
                  </Link>
                </>
              )}

              {logoutError && (
                <p role="alert" className="px-4 py-2 text-xs text-red-600">
                  {logoutError}
                </p>
              )}

            </div>
          )}

        </div>


        {/* Hidden until we know, so it doesn't flash for logged-in users */}
        {!user && !isLoading && (
          <Link
            to="/login"
            className="hidden whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 md:block"
          >
            Log In
          </Link>
        )}

        {/* Plan a Trip */}
        <Link
          to="/plan-trip"
          className="hidden items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 sm:flex"
        >
          <Plus size={18} />
          Plan a Trip
        </Link>

        {/* Menu button (phones and tablets) */}
        <button
          type="button"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
          aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={isMenuOpen}
        >
          {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

      </div>

      {/* Menu (phones and tablets) */}
      {isMenuOpen && (
        <div className="absolute inset-x-0 top-20 z-40 border-b border-slate-200 bg-white p-4 shadow-xl lg:hidden">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) =>
                `block rounded-xl px-4 py-3 text-sm ${
                  isActive
                    ? 'bg-indigo-50 font-semibold text-indigo-600'
                    : 'font-medium text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}

          <Link
            to="/plan-trip"
            onClick={() => setIsMenuOpen(false)}
            className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 sm:hidden"
          >
            <Plus size={18} />
            Plan a Trip
          </Link>
        </div>
      )}

    </nav>
  )
}

export default Navbar