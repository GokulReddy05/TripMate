import { CalendarDays, Heart, ListChecks, Luggage } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import tripPreview from '../../assets/images/trip-preview.png'
import { useAuth } from '../../context/useAuth'
import PageHeader from '../common/PageHeader'

const highlights = [
  { icon: CalendarDays, text: 'Plan every day of your trip' },
  { icon: ListChecks, text: 'Get ready with a checklist' },
  { icon: Heart, text: "Save places you'd love to visit" },
]

// The shared frame of the Login and Signup pages
const AuthLayout = ({ title, accent, description, children }) => {
  const { user, isLoading } = useAuth()
  const from = useLocation().state?.from

  // Also moves on right after logging in, to the page that asked for it
  if (user) return <Navigate to={from ?? '/'} replace state={from?.state} />

  return (
    <div className="flex min-h-screen items-center bg-slate-50">
      <main className="w-full px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto grid max-w-xl overflow-hidden rounded-3xl bg-white shadow-sm lg:max-w-5xl lg:grid-cols-2">
          <section className="relative hidden lg:block">
            <img
              src={tripPreview}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/30 to-transparent" />

            <div className="relative flex h-full flex-col justify-end p-8 text-white">
              <p className="caveat text-4xl font-semibold">
                Adventure awaits!
              </p>

              <ul className="mt-4 space-y-3">
                {highlights.map((highlight) => {
                  const HighlightIcon = highlight.icon

                  return (
                    <li
                      key={highlight.text}
                      className="flex items-center gap-3 text-sm font-medium"
                    >
                      <HighlightIcon size={18} className="shrink-0" />
                      {highlight.text}
                    </li>
                  )
                })}
              </ul>
            </div>
          </section>

          <section
            aria-busy={isLoading}
            className="min-w-0 px-6 py-8 sm:px-10 lg:py-12"
          >
            <Link
              to="/"
              className="mb-8 inline-flex items-center gap-2 text-xl font-bold text-slate-900"
            >
              <Luggage size={30} className="text-indigo-600" />
              <span>
                Trip<span className="text-indigo-600">Mate</span>
              </span>
            </Link>

            <PageHeader
              title={title}
              accent={accent}
              description={description}
            />

            {children}
          </section>
        </div>
      </main>
    </div>
  )
}

export default AuthLayout
