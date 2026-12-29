import { getTripStatus } from '../../utils/tripInfo'

const statusStyles = {
  Upcoming: 'bg-emerald-100 text-emerald-700',
  Ongoing: 'bg-indigo-100 text-indigo-700',
  Completed: 'bg-slate-100 text-slate-600',
}

const TripStatusBadge = ({ trip }) => {
  const status = getTripStatus(trip)

  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[status]}`}
    >
      {status}
    </span>
  )
}

export default TripStatusBadge
