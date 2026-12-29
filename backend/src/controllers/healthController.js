import { isDatabaseReady } from '../services/healthService.js'

export async function getHealth(req, res) {
  const ready = await isDatabaseReady()

  res.status(ready ? 200 : 503).json({
    status: ready ? 'ok' : 'unavailable',
    database: ready ? 'connected' : 'unreachable',
  })
}
