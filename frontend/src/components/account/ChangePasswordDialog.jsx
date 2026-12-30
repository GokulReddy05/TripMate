import { useState } from 'react'
import { sendNewPassword } from '../../api/security'
import AuthField from '../auth/AuthField'
import FormDialog from '../common/FormDialog'

const ChangePasswordDialog = ({ hasPassword, onDone, onClose }) => {
  const [values, setValues] = useState({
    currentPassword: '',
    newPassword: '',
    repeated: '',
  })
  const [errors, setErrors] = useState({})
  const [isBusy, setIsBusy] = useState(false)

  const getFieldProps = (name) => ({
    name,
    type: 'password',
    value: values[name],
    error: errors[name],
    onChange: (e) => {
      setValues({ ...values, [name]: e.target.value })
      setErrors({})
    },
  })

  async function handleSubmit() {
    if (values.newPassword !== values.repeated) {
      setErrors({ repeated: 'The two new passwords are different.' })
      return false
    }

    setIsBusy(true)
    setErrors({})

    try {
      const { currentPassword, newPassword } = values
      await sendNewPassword({ currentPassword, newPassword })
      onDone()
      return true
    } catch (error) {
      const currentPassword = error.getFieldError('currentPassword')
      const newPassword = error.getFieldError('newPassword')

      setErrors({
        currentPassword,
        newPassword,
        form: !currentPassword && !newPassword && error.message,
      })
      setIsBusy(false)
      return false
    }
  }

  return (
    <FormDialog
      title={hasPassword ? 'Change your password' : 'Set a password'}
      description="Your other devices will be logged out."
      error={errors.form}
      isBusy={isBusy}
      canSubmit={
        (!hasPassword || values.currentPassword) &&
        values.newPassword &&
        values.repeated
      }
      submitLabel="Save Password"
      busyLabel="Saving..."
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      {hasPassword && (
        <AuthField
          label="Current password"
          autoComplete="current-password"
          {...getFieldProps('currentPassword')}
        />
      )}
      <AuthField
        label="New password"
        autoComplete="new-password"
        hint="Use at least 8 characters."
        {...getFieldProps('newPassword')}
      />
      <AuthField
        label="New password again"
        autoComplete="new-password"
        {...getFieldProps('repeated')}
      />
    </FormDialog>
  )
}

export default ChangePasswordDialog
