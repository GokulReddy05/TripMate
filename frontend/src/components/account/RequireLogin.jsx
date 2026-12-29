import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { useData } from '../../context/useData'
import PageMessage from '../common/PageMessage'

// Shows its pages only when the user is logged in and their data has loaded
const RequireLogin = () => {
  const { user, isLoading: isAuthLoading } = useAuth()
  const { isLoading, error, reload } = useData()
  const location = useLocation()

  if (!user && !isAuthLoading) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (isLoading) {
    return <PageMessage title="Loading your trips..." />
  }

  if (error) {
    return (
      <PageMessage title="We couldn't load your trips" text={error}>
        <button
          type="button"
          onClick={reload}
          className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Try Again
        </button>
      </PageMessage>
    )
  }

  return <Outlet />
}

export default RequireLogin
