import { HttpError } from './errors.js'

// Checks parts of the request, e.g. validate({ body: tripSchema }), and
// replaces them with the cleaned values
export function validate(schemas) {
  return (req, res, next) => {
    const details = []

    for (const [part, schema] of Object.entries(schemas)) {
      const result = schema.safeParse(req[part])

      if (result.success) {
        req[part] = result.data
      } else {
        for (const issue of result.error.issues) {
          details.push({ field: issue.path.join('.'), message: issue.message })
        }
      }
    }

    if (details.length > 0) {
      next(
        new HttpError(400, 'invalid_data', 'Please check your details.', details)
      )
      return
    }

    next()
  }
}
