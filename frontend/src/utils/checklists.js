import {
  readStoredValue,
  useStoredValue,
  writeStoredValue,
} from './browserStore'

export const CHECKLISTS_KEY = 'tripmateChecklists'

const defaultItems = [
  'Passport',
  'Visa',
  'Flights',
  'Hotel',
  'Travel insurance',
  'Packing',
].map((label) => ({ id: label, label, done: false }))

// The checklist of one trip, and a function to save a new version of it.
// Saving throws if browser storage is unavailable or full.
export function useChecklist(tripId) {
  const checklists = useStoredValue(CHECKLISTS_KEY)

  function saveItems(items) {
    writeStoredValue(CHECKLISTS_KEY, { ...checklists, [tripId]: items })
  }

  return { items: checklists?.[tripId] ?? defaultItems, saveItems }
}

export function deleteChecklist(tripId) {
  const checklists = readStoredValue(CHECKLISTS_KEY)

  if (checklists?.[tripId]) {
    const others = { ...checklists }
    delete others[tripId]
    writeStoredValue(CHECKLISTS_KEY, others)
  }
}
