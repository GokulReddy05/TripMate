// An error whose message is safe to show to the user
export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

// Used by routes whose service doesn't exist yet
export function notBuilt() {
  return new HttpError(501, 'not_built', 'This is not built yet.')
}

export function notFound(req, res, next) {
  next(new HttpError(404, 'not_found', 'Not found.'))
}

// Every error leaves the API in one shape: { error: { code, message, details } }
export function handleErrors(error, req, res, next) {
  if (res.headersSent) {
    next(error)
    return
  }

  if (error instanceof HttpError) {
    const { status, code, message, details } = error
    res.status(status).json({ error: { code, message, details } })
    return
  }

  // Raised by express.json for bad or oversized bodies
  if (error.type === 'entity.parse.failed') {
    res.status(400).json({
      error: { code: 'invalid_json', message: 'The request is not valid JSON.' },
    })
    return
  }

  if (error.type === 'entity.too.large') {
    res.status(413).json({
      error: { code: 'too_large', message: 'The request is too large.' },
    })
    return
  }

  console.error(`${req.method} ${req.path} failed:`, error)
  res.status(500).json({
    error: {
      code: 'server_error',
      message: 'Something went wrong. Please try again.',
    },
  })
}
