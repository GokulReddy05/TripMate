import { useState } from 'react'
import AuthField from './AuthField'

// A form for the given fields: { name, label, required, ...input props }.
// `notice` is shown above the button until the form is sent.
const AuthForm = ({ fields, notice, submitLabel, busyLabel, onSubmit }) => {
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map((field) => [field.name, '']))
  )
  const [fieldErrors, setFieldErrors] = useState({})
  const [message, setMessage] = useState(notice)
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
      setMessage(null)
      setFieldErrors(
        Object.fromEntries(missing.map((field) => [field.name, field.required]))
      )
      return
    }

    setIsBusy(true)
    setMessage(null)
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
        setMessage({ type: 'error', text: error.message })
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

      {message && (
        <p
          role={message.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl px-4 py-3 text-sm font-medium ${
            message.type === 'error'
              ? 'bg-red-50 text-red-600'
              : 'bg-emerald-100 text-emerald-700'
          }`}
        >
          {message.text}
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
