// The currencies prices can be searched in
export const currencies = [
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

const byTimeZone = [
  [/^Asia\/(Kolkata|Calcutta)$/, 'INR'],
  [/^Europe\/London$/, 'GBP'],
  [/^Europe\/Zurich$/, 'CHF'],
  [/^Europe\//, 'EUR'],
  [/^Australia\//, 'AUD'],
  [/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax)$/, 'CAD'],
  [/^Asia\/Tokyo$/, 'JPY'],
  [/^Asia\/Singapore$/, 'SGD'],
  [/^Asia\/Dubai$/, 'AED'],
]

// The currency the user most likely pays in
export function guessCurrency(timeZone) {
  return byTimeZone.find(([zone]) => zone.test(timeZone))?.[1] ?? 'USD'
}
