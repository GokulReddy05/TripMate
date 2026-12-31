import cookieParser from 'cookie-parser'
import express from 'express'
import { env, isProduction } from './config/env.js'
import { prisma } from './lib/prisma.js'
import { checkOrigin } from './middleware/checkOrigin.js'
import { handleErrors, notFound } from './middleware/errors.js'
import { servePages } from './middleware/pages.js'
import { apiLimiter } from './middleware/rateLimits.js'
import { requestLog } from './middleware/requestLog.js'
import { securityHeaders } from './middleware/securityHeaders.js'
import { aiRoutes } from './routes/aiRoutes.js'
import { authRoutes } from './routes/authRoutes.js'
import { documentRoutes } from './routes/documentRoutes.js'
import { healthRoutes } from './routes/healthRoutes.js'
import { memoryRoutes } from './routes/memoryRoutes.js'
import { profileRoutes } from './routes/profileRoutes.js'
import { securityRoutes } from './routes/securityRoutes.js'
import { tripRoutes } from './routes/tripRoutes.js'

export const app = express()

app.set('trust proxy', env.TRUST_PROXY)
app.use(securityHeaders)

if (env.NODE_ENV !== 'test') {
  app.use('/api', requestLog)
}

app.use('/api', apiLimiter, checkOrigin)
app.use(express.json({ limit: '500kb' }))
app.use(cookieParser())

app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/security', securityRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/trips', tripRoutes)
app.use('/api/documents', documentRoutes)
app.use('/api/memories', memoryRoutes)
app.use('/api/ai', aiRoutes)

// Online, the pages and the API share this server and one address
if (isProduction) {
  app.use(servePages())
}

app.use(notFound)
app.use(handleErrors)

// Tests import the app and start it on their own port
if (env.NODE_ENV !== 'test') {
  const server = app.listen(env.PORT, (error) => {
    if (error) throw error
    console.log(`TripMate API running on http://localhost:${env.PORT}`)
  })

  // Finish open requests before stopping
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      server.close(async () => {
        await prisma.$disconnect()
        process.exit(0)
      })
    })
  }
}
