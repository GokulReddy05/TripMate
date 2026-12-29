import {
  clearLoginCookies,
  readLoginCookies,
  setLoginCookies,
} from '../lib/cookies.js'
import { getAccount, logIn, logOut, signUp } from '../services/authService.js'

export async function signup(req, res) {
  const { session, user } = await signUp({
    ...req.body,
    // Already checked against the allowed addresses by checkOrigin
    confirmUrl: `${req.get('origin')}/login`,
  })

  if (!session) {
    res.status(202).json({ user: null, confirmEmail: true })
    return
  }

  setLoginCookies(res, session)
  res.status(201).json({ user, confirmEmail: false })
}

export async function login(req, res) {
  const { session, user } = await logIn(req.body)

  setLoginCookies(res, session)
  res.json({ user })
}

export async function logout(req, res) {
  await logOut(readLoginCookies(req))

  clearLoginCookies(res)
  res.status(204).end()
}

export async function getMe(req, res) {
  res.json({ user: await getAccount(req.user) })
}
