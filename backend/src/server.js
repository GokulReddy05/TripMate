import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { prisma } from './lib/prisma.js'
import { checkOrigin } from './middleware/checkOrigin.js'
import { handleErrors, notFound } from './middleware/errors.js'
import { apiLimiter } from './middleware/rateLimits.js'
import { requestLog } from './middleware/requestLog.js'
import { apiRoutes } from './routes/index.js'

export const app = express()

app.set('trust proxy', env.TRUST_PROXY)
app.use(helmet())

if (env.NODE_ENV !== 'test') {
  app.use(requestLog)
}

app.use('/api', apiLimiter, checkOrigin)
app.use(express.json({ limit: '500kb' }))
app.use(cookieParser())

app.use('/api', apiRoutes)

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
