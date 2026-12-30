import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  confirmTwoFactor,
  startTwoFactor,
  stopTwoFactor,
} from '../../api/security'
import AuthField from '../auth/AuthField'
import FormDialog from '../common/FormDialog'

const steps = {
  password: {
    title: 'Turn on two-factor authentication',
    description:
      'Logging in will also need a code from an authenticator app, such as Google Authenticator.',
    submitLabel: 'Continue',
  },
  scan: {
    title: 'Scan this with your app',
    description: 'Then enter the 6 digits that the app shows.',
    submitLabel: 'Turn On',
  },
  codes: {
    title: 'Save your recovery codes',
    description:
      "Each one logs you in once if you lose your phone. They won't be shown again.",
    submitLabel: 'I Saved Them',
  },
  off: {
    title: 'Turn off two-factor authentication?',
    description: 'Enter a code from your app, or a recovery code.',
    submitLabel: 'Turn Off',
  },
}

// Turns it on in three steps, or off in one
const TwoFactorDialog = ({ isOn, hasPassword, onChange, onClose }) => {
  const [step, setStep] = useState(isOn ? 'off' : 'password')
  const [value, setValue] = useState('')
  const [setup, setSetup] = useState(null)
  const [recoveryCodes, setRecoveryCodes] = useState([])
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  const isPassword = step === 'password'
  const hasInput = step !== 'codes' && (!isPassword || hasPassword)

  async function takeStep() {
    if (step === 'password') {
      setSetup(await startTwoFactor(value))
      setStep('scan')
    } else if (step === 'scan') {
      setRecoveryCodes(await confirmTwoFactor(value))
      setStep('codes')
      onChange('Two-factor authentication is on.')
    } else {
      await stopTwoFactor(value)
      onChange('Two-factor authentication is off.')
    }

    setValue('')
  }

  async function handleSubmit() {
    if (step === 'codes') return true

    setIsBusy(true)
    setError('')

    try {
      await takeStep()
      setIsBusy(false)
      return step === 'off'
    } catch (error) {
      setError(error.getFieldError?.('code') ?? error.message)
      setIsBusy(false)
      return false
    }
  }

  return (
    <FormDialog
      {...steps[step]}
      error={error}
      isBusy={isBusy}
      canSubmit={!hasInput || Boolean(value.trim())}
      busyLabel="Checking..."
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      {step === 'scan' && (
        <div className="text-center">
          <QRCodeSVG
            value={setup.url}
            size={176}
            marginSize={2}
            title="QR code for your authenticator app"
            className="mx-auto"
          />
          <p className="mt-3 text-xs text-slate-500">
            Can't scan it? Type this key into the app:
          </p>
          <p className="mt-1 break-all font-mono text-sm text-slate-800">
            {setup.secret.match(/.{4}/g).join(' ')}
          </p>
        </div>
      )}

      {step === 'codes' && (
        <ul className="grid grid-cols-2 gap-2 rounded-2xl bg-indigo-50 p-4 text-center font-mono text-sm text-slate-800">
          {recoveryCodes.map((code) => (
            <li key={code}>{code}</li>
          ))}
        </ul>
      )}

      {hasInput && (
        <AuthField
          key={step}
          label={isPassword ? 'Your password' : 'Code'}
          type={isPassword ? 'password' : 'text'}
          autoComplete={isPassword ? 'current-password' : 'one-time-code'}
          inputMode={step === 'scan' ? 'numeric' : undefined}
          maxLength={isPassword ? 200 : 20}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      )}
    </FormDialog>
  )
}

export default TwoFactorDialog
