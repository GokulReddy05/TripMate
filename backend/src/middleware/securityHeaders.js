import helmet from 'helmet'

// The only other sites the pages may call. Pictures can come from any secure
// site, as hotels and airlines keep theirs in many places.
const calledSites = [
  'https://photon.komoot.io',
  'https://geocoding-api.open-meteo.com',
  'https://en.wikipedia.org',
  'https://en.wikivoyage.org',
]

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      connectSrc: ["'self'", ...calledSites],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
    },
  },
  // OpenStreetMap needs to know which site shows its maps
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
})
