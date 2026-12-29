import {
  removeStoredValues,
  useStoredValue,
  writeStoredValue,
} from './browserStore'
import { CHECKLISTS_KEY } from './checklists'
import { TRIPS_KEY } from './tripStorage'

const PROFILE_KEY = 'tripmateProfile'
const SETTINGS_KEY = 'tripmateSettings'
const FAVORITES_KEY = 'tripmateFavorites'

const defaultProfile = { name: 'Gokul', homeCity: '', about: '' }
const defaultSettings = { travelType: 'Couple', timeFormat: '24h' }

export function useProfile() {
  return { ...defaultProfile, ...useStoredValue(PROFILE_KEY) }
}

export function saveProfile(profile) {
  writeStoredValue(PROFILE_KEY, profile)
}

export function useSettings() {
  return { ...defaultSettings, ...useStoredValue(SETTINGS_KEY) }
}

export function saveSettings(settings) {
  writeStoredValue(SETTINGS_KEY, settings)
}

// Ids of saved destinations, and a function to save or unsave one
export function useFavorites() {
  const stored = useStoredValue(FAVORITES_KEY)
  const favorites = Array.isArray(stored) ? stored : []

  function toggleFavorite(id) {
    try {
      writeStoredValue(
        FAVORITES_KEY,
        favorites.includes(id)
          ? favorites.filter((favorite) => favorite !== id)
          : [...favorites, id]
      )
    } catch {
      // Storage is unavailable, so the heart simply stays as it was
    }
  }

  return { favorites, toggleFavorite }
}

export function deleteAllData() {
  removeStoredValues([
    TRIPS_KEY,
    PROFILE_KEY,
    SETTINGS_KEY,
    FAVORITES_KEY,
    CHECKLISTS_KEY,
  ])
}
