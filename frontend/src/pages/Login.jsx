import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import AuthForm from '../components/auth/AuthForm'
import AuthLayout from '../components/auth/AuthLayout'
import GoogleButton from '../components/auth/GoogleButton'
import { useAuth } from '../context/useAuth'

const fields = [
  {
    name: 'email',
    label: 'Email',
    type: 'email',
    autoComplete: 'email',
    placeholder: 'you@example.com',
    required: 'Enter your email.',
  },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'current-password',
    required: 'Enter your password.',
  },
]

const codeFields = [
  {
    name: 'code',
    label: 'Code',
    autoComplete: 'one-time-code',
    maxLength: 20,
    autoFocus: true,
    placeholder: '123456',
    hint: 'From your authenticator app, or one of your recovery codes.',
    required: 'Enter your code.',
  },
]

// The backend returns here with one of these when Google login fails
const googleErrors = {
  google_cancelled: 'Google login was cancelled.',
  google_failed: 'Google login did not work. Please try again.',
  google_not_ready: "Google login isn't set up yet. Use your email instead.",
}

const Login = () => {
  const { logIn, logInWithCode } = useAuth()
  const [searchParams] = useSearchParams()
  const { state } = useLocation()
  // Google logins that need a code come back with ?step=code
  const [needsCode, setNeedsCode] = useState(
    searchParams.get('step') === 'code'
  )

  if (needsCode) {
    return (
      <AuthLayout
        title="One More"
        accent="Step"
        description="Your account is protected with two-factor authentication."
      >
        <AuthForm
          key="code"
          fields={codeFields}
          submitLabel="Log In"
          busyLabel="Checking..."
          onSubmit={logInWithCode}
        />

        <button
          type="button"
          onClick={() => setNeedsCode(false)}
          className="mt-6 w-full text-center text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          Start again
        </button>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Welcome"
      accent="Back"
      description="Log in to your TripMate account."
    >
      <AuthForm
        fields={fields}
        initialError={googleErrors[searchParams.get('error')]}
        submitLabel="Log In"
        busyLabel="Logging in..."
        onSubmit={async (details) => setNeedsCode(await logIn(details))}
      />

      <GoogleButton />

      <p className="mt-6 text-center text-sm text-slate-500">
        New to TripMate?{' '}
        <Link
          to="/signup"
          state={state}
          className="font-medium text-indigo-600 hover:text-indigo-800"
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}

export default Login
