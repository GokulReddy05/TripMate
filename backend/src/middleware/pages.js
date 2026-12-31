import { fileURLToPath } from 'node:url'
import express from 'express'
import { notFound } from './errors.js'

const PAGES_FOLDER = fileURLToPath(
  new URL('../../../frontend/dist', import.meta.url)
)

// Sends the built React app. While developing, Vite does this instead.
export function servePages(folder = PAGES_FOLDER) {
  const pages = express.Router()

  // These files get a new name whenever they change, so browsers keep them
  pages.use(
    '/assets',
    express.static(`${folder}/assets`, { immutable: true, maxAge: '1y' }),
    notFound
  )
  pages.use(express.static(folder))

  // React Router picks the page, so every other address gets the same file
  pages.get('/{*path}', (req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) {
      next()
      return
    }

    res.sendFile('index.html', { root: folder })
  })

  return pages
}
