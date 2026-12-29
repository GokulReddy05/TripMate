import { useMemo, useSyncExternalStore } from 'react'

// Small values kept in this browser. Every component using the same key
// updates when it changes, including in other open tabs.
const listeners = new Set()

function subscribe(listener) {
  listeners.add(listener)
  window.addEventListener('storage', listener)

  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function readRaw(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function parse(raw) {
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

// Both return null when nothing is stored or it can't be read
export function readStoredValue(key) {
  return parse(readRaw(key))
}

export function useStoredValue(key) {
  const raw = useSyncExternalStore(subscribe, () => readRaw(key))

  return useMemo(() => parse(raw), [raw])
}

// Throws if browser storage is unavailable or full
export function writeStoredValue(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
  listeners.forEach((listener) => listener())
}

export function removeStoredValues(keys) {
  keys.forEach((key) => localStorage.removeItem(key))
  listeners.forEach((listener) => listener())
}
