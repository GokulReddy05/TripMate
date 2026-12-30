import {
  BedDouble,
  Bus,
  CircleEllipsis,
  Coffee,
  MapPin,
  Plane,
  ShoppingBag,
  Utensils,
} from 'lucide-react'
import { isFlight, isHotel, isLanding } from '../utils/bookings'

// isPlace: counts towards the "Places" total of a trip
export const activityCategories = [
  { name: 'Activity', icon: MapPin, isPlace: true },
  { name: 'Cafe', icon: Coffee, isPlace: true },
  { name: 'Food', icon: Utensils, isPlace: true },
  { name: 'Shopping', icon: ShoppingBag, isPlace: true },
  { name: 'Transport', icon: Bus, isPlace: false },
  { name: 'Other', icon: CircleEllipsis, isPlace: false },
]

export function getActivityIcon(activity) {
  if (isFlight(activity) || isLanding(activity)) return Plane
  if (isHotel(activity)) return BedDouble

  return (
    activityCategories.find(({ name }) => name === activity.category)?.icon ??
    MapPin
  )
}
