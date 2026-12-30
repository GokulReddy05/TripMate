import { useSyncExternalStore } from 'react'
import { getToday } from '../utils/tripDates'

function subscribe(onCheck) {
  const timer = setInterval(onCheck, 60 * 1000)
  // Timers sleep in tabs that aren't open
  document.addEventListener('visibilitychange', onCheck)

  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onCheck)
  }
}

// Today's date, which also changes at midnight while the page is open
export function useToday() {
  return useSyncExternalStore(subscribe, getToday)
}
