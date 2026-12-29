import { useState } from 'react'
import AuthField from './AuthField'

// A form for the given fields: { name, label, required, ...input props }.
// `initialError` is shown above the button until the form is sent.
const AuthForm = ({ fields, initialError, submitLabel, busyLabel, onSubmit }) => {
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map((field) => [field.name, '']))
  )
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState(initialError)
  const [isBusy, setIsBusy] = useState(false)

  function handleChange(e) {
    const { name, value } = e.target

    setValues({ ...values, [name]: value })
    setFieldErrors({ ...fieldErrors, [name]: undefined })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (isBusy) return

    const missing = fields.filter((field) => !values[field.name].trim())

    if (missing.length > 0) {
      setError('')
      setFieldErrors(
        Object.fromEntries(missing.map((field) => [field.name, field.required]))
      )
      return
    }

    setIsBusy(true)
    setError('')
    setFieldErrors({})

    try {
      await onSubmit(values)
    } catch (error) {
      const newErrors = Object.fromEntries(
        fields
          .map((field) => [field.name, error.getFieldError?.(field.name)])
          .filter(([, text]) => text)
      )

      setFieldErrors(newErrors)
      if (Object.keys(newErrors).length === 0) {
        setError(error.message)
      }
    }

    setIsBusy(false)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
      {fields.map(({ name, required, ...field }) => (
        <AuthField
          key={name}
          name={name}
          aria-required={Boolean(required)}
          value={values[name]}
          onChange={handleChange}
          error={fieldErrors[name]}
          {...field}
        />
      ))}

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
        >
          {error}
        </p>
      )}

      <button
        disabled={isBusy}
        className="w-full rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
      >
        {isBusy ? busyLabel : submitLabel}
      </button>
    </form>
  )
}

export default AuthForm
