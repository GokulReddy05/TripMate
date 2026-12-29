import {
  Bus,
  CircleEllipsis,
  Coffee,
  MapPin,
  ShoppingBag,
  Utensils,
} from 'lucide-react'

// isPlace: counts towards the "Places" total of a trip
export const activityCategories = [
  { name: 'Activity', icon: MapPin, isPlace: true },
  { name: 'Cafe', icon: Coffee, isPlace: true },
  { name: 'Food', icon: Utensils, isPlace: true },
  { name: 'Shopping', icon: ShoppingBag, isPlace: true },
  { name: 'Transport', icon: Bus, isPlace: false },
  { name: 'Other', icon: CircleEllipsis, isPlace: false },
]
