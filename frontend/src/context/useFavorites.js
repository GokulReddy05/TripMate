import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './useAuth'
import { useData } from './useData'

// Ids of saved destinations, and a function to save or unsave one.
// Asks visitors to log in first.
export function useFavorites() {
  const { user } = useAuth()
  const { profile, setPlaceSaved } = useData()
  const navigate = useNavigate()
  const location = useLocation()
  const favorites = profile?.savedPlaces ?? []

  function toggleFavorite(placeId) {
    if (!user) {
      navigate('/login', { state: { from: location } })
      return
    }

    // Still loading, so it isn't known whether the place is saved
    if (!profile) return

    setPlaceSaved(placeId, !favorites.includes(placeId)).catch(() => {
      // The heart has already gone back to how it was
    })
  }

  return { favorites, toggleFavorite }
}
