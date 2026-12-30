import { useState } from 'react'
import { uploadDocument } from '../../api/documents'
import { useData } from '../../context/useData'
import {
  addToTrip,
  getDocumentName,
  getDocumentType,
  planFlight,
  planHotel,
} from '../../utils/bookings'
import FormDialog from '../common/FormDialog'
import FormField from '../common/FormField'
import FileField from '../essentials/FileField'

// Adds a flight or hotel the user already booked, with its file if they have it
const BookingDialog = ({ kind, trip, date, onAdded, onUploaded, onClose }) => {
  const { saveTrip } = useData()
  const isFlight = kind === 'flight'
  const [form, setForm] = useState({
    from: '',
    to: '',
    departure: `${date}T09:00`,
    arrival: '',
    name: '',
    checkIn: date,
    checkOut: trip.endDate,
    details: '',
  })
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  // Saved in the plan, so that trying a failed upload again doesn't repeat it
  const [saved, setSaved] = useState(null)

  const bind = (field) => ({
    value: form[field],
    disabled: Boolean(saved),
    onChange: (e) => setForm({ ...form, [field]: e.target.value }),
  })

  function getPlans() {
    const notes = [form.details.trim()]

    return isFlight
      ? planFlight({
          ...form,
          from: form.from.trim(),
          to: form.to.trim(),
          notes,
        })
      : planHotel({ ...form, notes })
  }

  async function handleSubmit() {
    const needed = isFlight ? [form.from, form.to] : [form.name]

    if (needed.some((text) => !text.trim())) {
      setError(isFlight ? 'Enter both places.' : 'Enter the name of the hotel.')
      return false
    }

    const [first] = getPlans()

    setIsSaving(true)
    setError('')

    try {
      if (!saved) {
        await saveTrip(addToTrip(trip, getPlans()))
        setSaved(first)
        onAdded()
      }
    } catch (error) {
      setError(`Not added. ${error.details?.[0]?.message ?? error.message}`)
      setIsSaving(false)
      return false
    }

    try {
      if (file) {
        onUploaded(
          await uploadDocument(trip.id, {
            file,
            type: getDocumentType(first.activity),
            name: getDocumentName(first.activity),
          })
        )
      }
      return true
    } catch (error) {
      setError(
        `Added to your plan, but the file was not uploaded. ${error.details?.[0]?.message ?? error.message}`
      )
      setIsSaving(false)
      return false
    }
  }

  return (
    <FormDialog
      title={isFlight ? 'Add Flight' : 'Add Hotel'}
      description={`Something you booked for ${trip.journeyName}.`}
      error={error}
      isBusy={isSaving}
      submitLabel={saved ? 'Upload Again' : 'Add'}
      busyLabel="Saving..."
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      {isFlight ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <FormField
              label="From"
              placeholder="HYD"
              required
              maxLength={40}
              {...bind('from')}
            />
            <FormField
              label="To"
              placeholder="ZRH"
              required
              maxLength={40}
              {...bind('to')}
            />
          </div>
          <FormField
            label="Departs"
            type="datetime-local"
            required
            min={`${trip.startDate}T00:00`}
            max={`${trip.endDate}T23:59`}
            {...bind('departure')}
          />
          <FormField
            label="Lands, in local time (optional)"
            type="datetime-local"
            {...bind('arrival')}
          />
        </>
      ) : (
        <>
          <FormField
            label="Hotel"
            required
            maxLength={100}
            {...bind('name')}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormField
              label="Check in"
              type="date"
              required
              min={trip.startDate}
              max={trip.endDate}
              {...bind('checkIn')}
            />
            <FormField
              label="Check out"
              type="date"
              required
              min={form.checkIn}
              max={trip.endDate}
              {...bind('checkOut')}
            />
          </div>
        </>
      )}

      <FormField
        label={
          isFlight
            ? 'Airline or flight number (optional)'
            : 'Address or details (optional)'
        }
        maxLength={300}
        {...bind('details')}
      />

      <FileField
        file={file}
        label={isFlight ? 'Add your ticket (optional)' : 'Add your booking (optional)'}
        onChange={(chosen, problem) => {
          setFile(chosen)
          setError(problem)
        }}
      />
    </FormDialog>
  )
}

export default BookingDialog
