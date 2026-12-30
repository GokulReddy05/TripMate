import {
  BedDouble,
  BookUser,
  FileText,
  ShieldCheck,
  Stamp,
  Ticket,
} from 'lucide-react'

// Same types as backend/src/schemas/documentSchemas.js
export const documentTypes = [
  {
    value: 'passport',
    label: 'Passport',
    hint: 'Saved once, for every trip',
    icon: BookUser,
    isForEveryTrip: true,
    canExpire: true,
  },
  {
    value: 'visa',
    label: 'Visa',
    hint: 'Saved once, for every trip',
    icon: Stamp,
    isForEveryTrip: true,
    canExpire: true,
  },
  {
    value: 'ticket',
    label: 'Tickets',
    hint: 'Flights, trains and passes',
    icon: Ticket,
  },
  {
    value: 'hotel',
    label: 'Hotel',
    hint: 'Reservations and check-in details',
    icon: BedDouble,
  },
  {
    value: 'insurance',
    label: 'Insurance',
    hint: 'Your policy and emergency numbers',
    icon: ShieldCheck,
    canExpire: true,
  },
  {
    value: 'other',
    label: 'Other',
    hint: 'Anything else you need with you',
    icon: FileText,
  },
]
