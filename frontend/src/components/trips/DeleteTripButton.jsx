import { useRef, useState } from 'react'
import { Trash } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../../context/useData'
import ConfirmDialog from '../common/ConfirmDialog'

const DeleteTripButton = ({ trip }) => {
  const { deleteTrip } = useData()
  const dialogRef = useRef(null)
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  function handleOpen() {
    setError('')
    dialogRef.current.showModal()
  }

  async function handleDelete() {
    setIsDeleting(true)
    setError('')

    try {
      await deleteTrip(trip.id)
      navigate('/trips', { replace: true })
    } catch (error) {
      setError(`This trip was not deleted. ${error.message}`)
      setIsDeleting(false)
    }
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
        isBusy={isDeleting}
        onConfirm={handleDelete}
      >
        "{trip.journeyName}" with its itinerary and documents will be
        removed. This can't be undone.
      </ConfirmDialog>
    </>
  )
}

export default DeleteTripButton
