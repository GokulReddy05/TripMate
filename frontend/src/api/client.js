// The only file that calls the backend
export class ApiError extends Error {
  constructor(status, { code, message, details } = {}) {
    super(message || 'Something went wrong. Please try again.')
    this.status = status
    this.code = code
    this.details = details ?? []
  }

  // The message for one form field, if the backend named it
  getFieldError(field) {
    return this.details.find((detail) => detail.field === field)?.message
  }
}

export async function callApi(path, { method = 'GET', body } = {}) {
  // The browser sets the type of a form with a file itself
  const isForm = body instanceof FormData
  let response

  try {
    response = await fetch(`/api${path}`, {
      method,
      headers:
        body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: isForm ? body : body && JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, {
      code: 'offline',
      message: "Can't reach TripMate. Check your connection and try again.",
    })
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new ApiError(response.status, data?.error)
  }

  return data
}
