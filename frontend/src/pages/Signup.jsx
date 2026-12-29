import { Link, useLocation } from 'react-router-dom'
import AuthForm from '../components/auth/AuthForm'
import AuthLayout from '../components/auth/AuthLayout'
import GoogleButton from '../components/auth/GoogleButton'
import { useAuth } from '../context/useAuth'

const fields = [
  {
    name: 'name',
    label: 'Name',
    autoComplete: 'name',
    maxLength: 40,
    placeholder: 'What should we call you?',
    required: 'Enter your name.',
  },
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
    autoComplete: 'new-password',
    hint: 'Use at least 8 characters.',
    required: 'Choose a password.',
  },
]

const Signup = () => {
  const { signUp } = useAuth()
  const { state } = useLocation()

  return (
    <AuthLayout
      title="Join"
      accent="TripMate"
      description="Create your free account."
    >
      <AuthForm
        fields={fields}
        submitLabel="Create Account"
        busyLabel="Creating your account..."
        onSubmit={signUp}
      />

      <GoogleButton />

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link
          to="/login"
          state={state}
          className="font-medium text-indigo-600 hover:text-indigo-800"
        >
          Log in
        </Link>
      </p>
    </AuthLayout>
  )
}

export default Signup
