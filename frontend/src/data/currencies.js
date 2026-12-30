// Same list as backend/src/lib/currency.js
const codes = [
  'INR',
  'USD',
  'EUR',
  'GBP',
  'CHF',
  'AUD',
  'CAD',
  'JPY',
  'SGD',
  'AED',
]
const names = new Intl.DisplayNames('en', { type: 'currency' })

export const currencies = codes.map((code) => ({
  value: code,
  label: `${code} – ${names.of(code)}`,
}))
