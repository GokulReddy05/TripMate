import { MapPin } from 'lucide-react'
import { useData } from '../../context/useData'
import { activityCategories } from '../../data/activityCategories'
import { formatTime } from '../../utils/tripDates'
import AiLabel from './AiLabel'

const ActivityItem = ({ activity }) => {
  const { timeFormat } = useData().profile

  const ActivityIcon =
    activityCategories.find(
      (category) => category.name === activity.category
    )?.icon || MapPin

  return (
    <div className="flex items-center gap-3 border-b border-slate-100 py-3 last:border-b-0">
      <p className="w-16 shrink-0 whitespace-nowrap text-xs font-medium text-slate-600">
        {formatTime(activity.time, timeFormat)}
      </p>

      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50">
        <ActivityIcon size={17} className="text-indigo-600" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold text-slate-800">
          {activity.title}
        </p>

        <p className="break-words text-xs text-slate-500">
          {[activity.category, activity.notes].filter(Boolean).join(' • ')}
        </p>
      </div>

      {activity.aiItineraryId && <AiLabel />}
    </div>
  )
}

export default ActivityItem
