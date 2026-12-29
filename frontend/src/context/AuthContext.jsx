import { useEffect, useState } from 'react'
import { callApi } from '../api/client'
import { AuthContext } from './useAuth'

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isCurrent = true

    // The login cookie can't be read here, so ask the backend who it is.
    // Any failure is treated as logged out, and the pages still work.
    callApi('/auth/me')
      .then((data) => data.user)
      .catch(() => null)
      .then((currentUser) => {
        if (!isCurrent) return

        setUser(currentUser)
        setIsLoading(false)
      })

    return () => {
      isCurrent = false
    }
  }, [])

  async function logIn(details) {
    const data = await callApi('/auth/login', { method: 'POST', body: details })
    setUser(data.user)
  }

  // Returns true when the user must confirm their email before logging in
  async function signUp(details) {
    const data = await callApi('/auth/signup', {
      method: 'POST',
      body: details,
    })
    setUser(data.user)

    return data.confirmEmail
  }

  async function logOut() {
    await callApi('/auth/logout', { method: 'POST' })
    setUser(null)
  }

  return (
    <AuthContext value={{ user, isLoading, logIn, signUp, logOut }}>
      {children}
    </AuthContext>
  )
}

export default AuthProvider
