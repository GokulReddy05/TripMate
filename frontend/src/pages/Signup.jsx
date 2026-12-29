import { useState } from 'react'
import { MailCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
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
  const [sentTo, setSentTo] = useState('')

  async function handleSubmit(values) {
    const mustConfirm = await signUp(values)

    if (mustConfirm) setSentTo(values.email.trim())
  }

  if (sentTo) {
    return (
      <AuthLayout
        title="Check"
        accent="Your Email"
        description="One last step before your first journey."
      >
        <div role="status" className="mt-6 rounded-2xl bg-indigo-50 px-5 py-6">
          <MailCheck size={28} className="text-indigo-600" />

          <p className="mt-3 break-words text-sm leading-6 text-slate-700">
            If <span className="font-semibold">{sentTo}</span> is new to
            TripMate, we sent it a link. Open it to confirm your email, then log
            in. If you can&apos;t find it, check your spam folder.
          </p>
        </div>

        <Link
          to="/login"
          className="mt-6 block rounded-xl bg-indigo-600 px-6 py-3 text-center text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Go to Log In
        </Link>
      </AuthLayout>
    )
  }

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
        onSubmit={handleSubmit}
      />

      <GoogleButton />

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-medium text-indigo-600 hover:text-indigo-800"
        >
          Log in
        </Link>
      </p>
    </AuthLayout>
  )
}

export default Signup
