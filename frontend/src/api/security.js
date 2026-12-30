import { callApi } from './client'

// { hasPassword, hasGoogle, isTwoFactorOn, recoveryCodesLeft, otherSessions }
export async function fetchSecurity() {
  return (await callApi('/security')).security
}

export function sendNewPassword(passwords) {
  return callApi('/security/password', { method: 'PUT', body: passwords })
}

export function logOutOthers() {
  return callApi('/security/other-sessions', { method: 'DELETE' })
}

// Returns { secret, url } for the authenticator app
export function startTwoFactor(password) {
  return callApi('/security/two-factor', { method: 'POST', body: { password } })
}

// Returns the recovery codes, which are only shown once
export async function confirmTwoFactor(code) {
  const data = await callApi('/security/two-factor/confirm', {
    method: 'POST',
    body: { code },
  })

  return data.recoveryCodes
}

export function stopTwoFactor(code) {
  return callApi('/security/two-factor', { method: 'DELETE', body: { code } })
}
