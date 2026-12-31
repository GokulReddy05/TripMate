import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'

const linkStyle = 'w-fit hover:text-indigo-600'

const pages = [
  {
    title: 'Plan',
    links: [
      { to: '/explore', label: 'Explore' },
      { to: '/trips', label: 'Trips' },
      { to: '/itinerary', label: 'Itinerary' },
      { to: '/ai', label: 'AI Assistant' },
      { to: '/memories', label: 'Memories' },
    ],
  },
  {
    title: 'Account',
    links: [
      { to: '/profile', label: 'Profile' },
      { to: '/settings', label: 'Settings' },
    ],
  },
]

const sources = [
  { href: 'https://www.openstreetmap.org/copyright', label: 'OpenStreetMap' },
  { href: 'https://open-meteo.com', label: 'Open-Meteo' },
  { href: 'https://commons.wikimedia.org', label: 'Wikimedia Commons' },
  {
    href: 'https://github.com/GokulReddy05/TripMate',
    label: 'Source code on GitHub',
  },
]

const Footer = () => {
  return (
    <footer className="mt-8 border-t border-slate-200 bg-white">
      <div className="mx-4 py-8 sm:mx-6 lg:mx-10">

        <div className="grid grid-cols-2 gap-8 lg:grid-cols-5 lg:gap-0">

          {/* Brand */}
          <div className="col-span-2 lg:col-span-1 lg:pr-8">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <span className="text-2xl">🧳</span>
              </div>

              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Trip<span className="text-indigo-600">Mate</span>
                </h2>

                <p className="text-xs text-slate-500">
                  Plan, Organize, Remember.
                </p>
              </div>
            </div>

            <p className="mt-5 max-w-xs text-sm leading-6 text-slate-600">
              Your AI travel companion for smarter journeys and timeless
              memories.
            </p>
          </div>

          {/* Pages */}
          {pages.map(({ title, links }) => (
            <div key={title} className="border-slate-200 lg:border-l lg:px-8">
              <h3 className="text-sm font-semibold text-slate-900">{title}</h3>

              <div className="mt-4 flex flex-col gap-2.5 text-sm text-slate-600">
                {links.map(({ to, label }) => (
                  <Link key={to} to={to} className={linkStyle}>
                    {label}
                  </Link>
                ))}
              </div>
            </div>
          ))}

          {/* Sources */}
          <div className="border-slate-200 lg:border-l lg:px-8">
            <h3 className="text-sm font-semibold text-slate-900">
              Built with
            </h3>

            <div className="mt-4 flex flex-col gap-2.5 text-sm text-slate-600">
              {sources.map(({ href, label }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkStyle}
                >
                  {label}
                </a>
              ))}
            </div>
          </div>

          {/* Next trip */}
          <div className="col-span-2 border-slate-200 lg:col-span-1 lg:border-l lg:pl-8">
            <h3 className="text-lg font-semibold text-indigo-600">
              Where to next?
            </h3>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              Plan every day yourself, or let the AI suggest a start.
            </p>

            <Link
              to="/plan-trip"
              className="mt-4 flex w-fit items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <Plus size={18} />
              Plan a Trip
            </Link>
          </div>

        </div>

        {/* Bottom */}
        <p className="mt-8 border-t border-slate-200 pt-5 text-xs text-slate-500">
          © {new Date().getFullYear()} TripMate. All rights reserved.
        </p>

      </div>
    </footer>
  )
}

export default Footer
