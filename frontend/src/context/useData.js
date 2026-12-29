import { createContext, useContext } from 'react'

export const DataContext = createContext(null)

// The logged-in user's trips and profile, and functions to change them.
// Those functions throw an error with a message for the user when they fail.
// `trips` is empty and `profile` is null while loading or logged out.
export function useData() {
  return useContext(DataContext)
}
