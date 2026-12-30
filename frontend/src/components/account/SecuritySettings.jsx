import { useEffect, useState } from 'react'
import { KeyRound, LogOut, MonitorSmartphone, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { fetchSecurity, logOutOthers } from '../../api/security'
import { useAuth } from '../../context/useAuth'
import ChangePasswordDialog from './ChangePasswordDialog'
import TwoFactorDialog from './TwoFactorDialog'

const SecurityRow = ({ icon, title, text, action, isRed, onClick, disabled }) => {
  const RowIcon = icon

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-4">
      <div className="min-w-0 flex-1 basis-52">
        <p className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <RowIcon size={17} className="shrink-0 text-indigo-600" />
          {title}
        </p>
        <p className="mt-1 text-xs text-slate-500">{text}</p>
      </div>

      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={`rounded-xl border bg-white px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
          isRed
            ? 'border-red-200 text-red-600 hover:border-red-300 hover:bg-red-50'
            : 'border-indigo-500 text-indigo-600 hover:bg-indigo-50'
        }`}
      >
        {action}
      </button>
    </li>
  )
}

// onMessage gets { type, text } to show at the top of the page
const SecuritySettings = ({ onMessage }) => {
  const { logOut } = useAuth()
  const navigate = useNavigate()
  const [security, setSecurity] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [openDialog, setOpenDialog] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    let isCurrent = true

    fetchSecurity()
      .then((loaded) => {
        if (!isCurrent) return
        setSecurity(loaded)
        setError('')
      })
      .catch((error) => {
        if (isCurrent) setError(error.message)
      })

    return () => {
      isCurrent = false
    }
  }, [attempt])

  function handleDone(text) {
    onMessage({ type: 'success', text })
    setAttempt((count) => count + 1)
  }

  async function run(work) {
    setIsBusy(true)
    onMessage(null)

    try {
      await work()
    } catch (error) {
      onMessage({ type: 'error', text: error.message })
    }

    setIsBusy(false)
  }

  const others = security?.otherSessions ?? 0

  return (
    <section className="rounded-3xl bg-white px-6 py-5 shadow-sm">
      <h2 className="text-xl font-bold text-slate-900">Security</h2>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}{' '}
          <button
            type="button"
            onClick={() => setAttempt((count) => count + 1)}
            className="font-semibold underline"
          >
            Try again
          </button>
        </p>
      )}

      <ul className="mt-2 divide-y divide-slate-100">
        <SecurityRow
          icon={KeyRound}
          title="Password"
          text={
            security?.hasPassword === false
              ? 'You log in with Google. A password is a second way in.'
              : 'Changing it logs out your other devices.'
          }
          action={
            security?.hasPassword === false ? 'Set Password' : 'Change Password'
          }
          disabled={!security}
          onClick={() => setOpenDialog('password')}
        />

        <SecurityRow
          icon={ShieldCheck}
          title="Two-factor authentication"
          text={
            security?.isTwoFactorOn
              ? `On. ${security.recoveryCodesLeft} recovery codes left.`
              : 'Off. Add a code from your phone to every login.'
          }
          action={security?.isTwoFactorOn ? 'Turn Off' : 'Turn On'}
          isRed={security?.isTwoFactorOn}
          disabled={!security}
          onClick={() => setOpenDialog('twoFactor')}
        />

        <SecurityRow
          icon={MonitorSmartphone}
          title="Other devices"
          text={
            others > 0
              ? `Logged in on ${others} other ${others === 1 ? 'device or browser' : 'devices or browsers'}. Logging out can take up to 15 minutes there.`
              : "You're not logged in anywhere else."
          }
          action="Log Out Others"
          disabled={isBusy || others === 0}
          onClick={() =>
            run(async () => {
              await logOutOthers()
              handleDone('Your other devices are logged out.')
            })
          }
        />

        <SecurityRow
          icon={LogOut}
          title="This device"
          text="Your trips stay safe in your account."
          action="Logout"
          isRed
          disabled={isBusy}
          onClick={() =>
            run(async () => {
              await logOut()
              navigate('/')
            })
          }
        />
      </ul>

      {openDialog === 'password' && (
        <ChangePasswordDialog
          hasPassword={security.hasPassword}
          onDone={() => handleDone('Your new password is saved.')}
          onClose={() => setOpenDialog('')}
        />
      )}

      {openDialog === 'twoFactor' && (
        <TwoFactorDialog
          isOn={security.isTwoFactorOn}
          hasPassword={security.hasPassword}
          onChange={handleDone}
          onClose={() => setOpenDialog('')}
        />
      )}
    </section>
  )
}

export default SecuritySettings
