import { readLoginCookies } from '../lib/cookies.js'
import * as securityService from '../services/securityService.js'
import * as sessionService from '../services/sessionService.js'
import * as twoFactorService from '../services/twoFactorService.js'

export async function getSecurity(req, res) {
  const { refreshToken } = readLoginCookies(req)

  res.json({
    security: await securityService.getSecurity(req.user.id, refreshToken),
  })
}

export async function changePassword(req, res) {
  const { refreshToken } = readLoginCookies(req)
  await securityService.changePassword(req.user.id, req.body, refreshToken)

  res.status(204).end()
}

export async function endOtherSessions(req, res) {
  const { refreshToken } = readLoginCookies(req)
  await sessionService.endOtherSessions(req.user.id, refreshToken)

  res.status(204).end()
}

export async function startTwoFactor(req, res) {
  res
    .status(201)
    .json(await securityService.setUpTwoFactor(req.user.id, req.body.password))
}

export async function confirmTwoFactor(req, res) {
  res.json({
    recoveryCodes: await twoFactorService.confirmTwoFactor(
      req.user.id,
      req.body.code
    ),
  })
}

export async function stopTwoFactor(req, res) {
  await twoFactorService.stopTwoFactor(req.user.id, req.body.code)

  res.status(204).end()
}
