import { useRef, useState } from 'react'
import { Trash } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { deleteTrip } from '../../utils/tripStorage'
import ConfirmDialog from '../common/ConfirmDialog'

const DeleteTripButton = ({ trip }) => {
  const dialogRef = useRef(null)
  const navigate = useNavigate()
  const [error, setError] = useState('')

  function handleOpen() {
    setError('')
    dialogRef.current.showModal()
  }

  function handleDelete() {
    try {
      deleteTrip(trip.id)
    } catch {
      setError('This trip could not be deleted. Please try again.')
      return
    }

    navigate('/trips', { replace: true })
  }

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-50"
      >
        <Trash size={16} />
        Delete Trip
      </button>

      <ConfirmDialog
        ref={dialogRef}
        title="Delete this trip?"
        cancelLabel="Keep Trip"
        error={error}
        onConfirm={handleDelete}
      >
        "{trip.journeyName}" and its itinerary will be removed. This can't
        be undone.
      </ConfirmDialog>
    </>
  )
}

export default DeleteTripButton
