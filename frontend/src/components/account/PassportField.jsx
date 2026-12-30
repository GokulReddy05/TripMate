import { useState } from 'react'
import { fetchPassportNumber } from '../../api/profile'

// Shows only the end of a saved number until the user asks for all of it.
// `value` is null while the saved number stays as it is.
const PassportField = ({ ending, value, onChange, className }) => {
  const [error, setError] = useState('')
  const isHidden = value === null && Boolean(ending)

  async function handleShow() {
    setError('')

    try {
      onChange(await fetchPassportNumber())
    } catch (error) {
      setError(error.message)
    }
  }

  return (
    <div className="min-w-0 text-sm font-semibold text-slate-600">
      <label htmlFor="passport-number">Passport number</label>

      <div className="relative">
        <input
          id="passport-number"
          autoComplete="off"
          spellCheck={false}
          maxLength={20}
          readOnly={isHidden}
          placeholder="Optional"
          value={isHidden ? `••••••${ending}` : (value ?? '')}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          aria-describedby="passport-note"
          className={className}
        />

        {isHidden && (
          <button
            type="button"
            onClick={handleShow}
            className="absolute bottom-1.5 right-2 rounded-lg px-3 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
          >
            Show or edit
          </button>
        )}
      </div>

      <p
        id="passport-note"
        className={`mt-1.5 text-xs font-normal ${error ? 'text-red-600' : 'text-slate-500'}`}
      >
        {error || 'Stored encrypted, and never sent to the AI.'}
      </p>
    </div>
  )
}

export default PassportField
