import { useState } from 'react'
import { useData } from '../../context/useData'
import { applyPlanFixes, getFixKey } from '../../utils/planFixes'
import FormDialog from '../common/FormDialog'
import PlanFixes from './PlanFixes'

// Moves what can't happen because of the trip's flights
const AdjustPlanDialog = ({ trip, fixes, onClose }) => {
  const { saveTrip } = useData()
  const [skipped, setSkipped] = useState([])
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const chosen = fixes.filter((fix) => !skipped.includes(getFixKey(fix)))

  async function handleSubmit() {
    setIsSaving(true)
    setError('')

    try {
      await saveTrip(applyPlanFixes(trip, chosen))
      return true
    } catch (error) {
      setError(`Not changed. ${error.details?.[0]?.message ?? error.message}`)
      setIsSaving(false)
      return false
    }
  }

  return (
    <FormDialog
      title="Fit your plan to your flights"
      description="These are planned before you land or after you leave for the airport. Untick anything that should stay."
      error={error}
      isBusy={isSaving}
      canSubmit={chosen.length > 0}
      submitLabel="Adjust"
      busyLabel="Adjusting..."
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <PlanFixes fixes={fixes} skipped={skipped} onSkip={setSkipped} />
    </FormDialog>
  )
}

export default AdjustPlanDialog
