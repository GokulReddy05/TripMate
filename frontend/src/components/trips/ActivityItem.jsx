import { MapPin } from 'lucide-react'
import { useData } from '../../context/useData'
import { activityCategories } from '../../data/activityCategories'
import { formatTime } from '../../utils/tripDates'
import AiLabel from './AiLabel'

// isLarge is for pages where the activities are the main content
const ActivityItem = ({ activity, isLarge = false }) => {
  const { timeFormat } = useData().profile

  const ActivityIcon =
    activityCategories.find(
      (category) => category.name === activity.category
    )?.icon || MapPin

  return (
    <div
      className={`flex items-center border-b border-slate-100 last:border-b-0 ${
        isLarge ? 'gap-3 py-4 sm:gap-5 sm:py-5' : 'gap-3 py-3'
      }`}
    >
      <p
        className={`w-16 shrink-0 whitespace-nowrap text-slate-600 ${
          isLarge ? 'text-sm font-semibold sm:w-20 sm:text-base' : 'text-xs font-medium'
        }`}
      >
        {formatTime(activity.time, timeFormat)}
      </p>

      <div
        className={`flex shrink-0 items-center justify-center bg-indigo-50 ${
          isLarge ? 'h-12 w-12 rounded-xl' : 'h-9 w-9 rounded-lg'
        }`}
      >
        <ActivityIcon size={isLarge ? 22 : 17} className="text-indigo-600" />
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={`break-words font-semibold text-slate-800 ${
            isLarge ? 'text-base sm:text-lg' : 'text-sm'
          }`}
        >
          {activity.title}
        </p>

        <p
          className={`break-words text-slate-500 ${
            isLarge ? 'mt-0.5 text-sm' : 'text-xs'
          }`}
        >
          {[activity.category, activity.notes].filter(Boolean).join(' • ')}
        </p>
      </div>

      {activity.aiItineraryId && <AiLabel />}
    </div>
  )
}

export default ActivityItem
