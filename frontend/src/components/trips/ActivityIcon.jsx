import { createElement } from 'react'
import { getActivityIcon } from '../../data/activityCategories'

// The icon of an activity's category, or a plane or bed for a booking
const ActivityIcon = ({ activity, size }) =>
  createElement(getActivityIcon(activity), {
    size,
    className: 'text-indigo-600',
  })

export default ActivityIcon
