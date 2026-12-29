import { useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

const AuthField = ({ label, type = 'text', hint, error, ...inputProps }) => {
  const id = useId()
  const [isVisible, setIsVisible] = useState(false)

  const isPassword = type === 'password'
  const note = error || hint

  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold text-slate-600">
        {label}
      </label>

      <div className="relative mt-2">
        <input
          id={id}
          type={isPassword && isVisible ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`w-full rounded-xl border px-4 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-indigo-400 ${
            isPassword ? 'pr-12' : ''
          } ${error ? 'border-red-300' : 'border-slate-200'}`}
          {...inputProps}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setIsVisible(!isVisible)}
            aria-label={isVisible ? 'Hide password' : 'Show password'}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:text-indigo-600"
          >
            {isVisible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>

      {note && (
        <p
          id={`${id}-note`}
          className={`mt-1.5 text-xs ${
            error ? 'font-medium text-red-600' : 'text-slate-500'
          }`}
        >
          {note}
        </p>
      )}
    </div>
  )
}

export default AuthField
