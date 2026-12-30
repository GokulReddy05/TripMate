import { useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import AddToTripDialog from './AddToTripDialog'

// getPlans returns what to add: [{ date, activity }]
const AddToTripButton = ({ name, getPlans, onAdded }) => {
  const [isOpen, setIsOpen] = useState(false)
  // { tripId, date }
  const [added, setAdded] = useState(null)
  const style =
    'mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition'

  if (added) {
    return (
      <Link
        to={`/itinerary?trip=${added.tripId}&date=${added.date}`}
        className={`${style} border-green-200 bg-green-50 text-green-700 hover:bg-green-100`}
      >
        <Check size={14} />
        See in Itinerary
      </Link>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Add ${name} to a trip`}
        className={`${style} border-indigo-500 text-indigo-600 hover:bg-indigo-50`}
      >
        <Plus size={14} />
        Add to Trip
      </button>

      {isOpen && (
        <AddToTripDialog
          plans={getPlans()}
          onAdded={(place) => {
            setAdded(place)
            onAdded()
          }}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  )
}

export default AddToTripButton
