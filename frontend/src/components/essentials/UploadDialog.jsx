import { useState } from 'react'
import { uploadDocument } from '../../api/documents'
import FormDialog from '../common/FormDialog'
import FormField from '../common/FormField'
import FileField from './FileField'

// Give fixedName when the file belongs to something in the plan
const UploadDialog = ({ type, trip, fixedName, onAdded, onClose }) => {
  const [file, setFile] = useState(null)
  const [name, setName] = useState(fixedName ?? type.label)
  const [expiresOn, setExpiresOn] = useState('')
  const [error, setError] = useState('')
  const [isUploading, setIsUploading] = useState(false)

  async function handleSubmit() {
    if (!file) {
      setError('Choose a file to upload.')
      return false
    }

    setIsUploading(true)
    setError('')

    try {
      onAdded(
        await uploadDocument(trip.id, {
          file,
          type: type.value,
          name,
          expiresOn,
        })
      )
      return true
    } catch (error) {
      setError(error.details?.[0]?.message ?? error.message)
      setIsUploading(false)
      return false
    }
  }

  return (
    <FormDialog
      title={`Add ${type.label}`}
      description={
        fixedName
          ? `For ${fixedName}. It is also saved in Essentials.`
          : `Only for ${trip.journeyName}.`
      }
      error={error}
      isBusy={isUploading}
      submitLabel="Upload"
      busyLabel="Uploading..."
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <FileField
        file={file}
        onChange={(chosen, problem) => {
          setFile(chosen)
          setError(problem)
        }}
      />

      {!fixedName && (
        <FormField
          label="Name"
          required
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      )}

      {type.canExpire && (
        <FormField
          label="Expiry date (optional)"
          type="date"
          value={expiresOn}
          onChange={(e) => setExpiresOn(e.target.value)}
        />
      )}
    </FormDialog>
  )
}

export default UploadDialog
