import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

// { user, isLoading, logIn, logInWithCode, signUp, logOut }, where user is null when
// nobody is logged in
export function useAuth() {
  return useContext(AuthContext)
}
