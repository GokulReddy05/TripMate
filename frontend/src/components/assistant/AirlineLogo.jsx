import { useState } from 'react'
import { Plane } from 'lucide-react'

// The airline's name is always next to it, so screen readers skip the logo
const AirlineLogo = ({ code }) => {
  const [hasFailed, setHasFailed] = useState(false)

  if (!code || hasFailed) {
    return (
      <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-50">
        <Plane size={16} className="text-indigo-600" />
      </span>
    )
  }

  return (
    <img
      src={`https://images.kiwi.com/airlines/128x128/${code}.png`}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setHasFailed(true)}
      className="size-8 rounded-lg object-contain"
    />
  )
}

export default AirlineLogo
