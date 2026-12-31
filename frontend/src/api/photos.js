// Real photos of places, from two free sites called directly by the browser.
// All of them are on Wikimedia Commons, where anyone may use them.
const TIMEOUT_MS = 10_000
const MAX_PHOTOS = 8
const WIDTH = 1280
const TILE_WIDTH = 330
// The longest address that can be saved with a trip
const MAX_URL = 500
// Not what people dream of
const DULL = /station|airport|\bmap\b|logo|parking/i

async function query(site, params) {
  const search = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    // Lets a browser on another site read the answer
    origin: '*',
    ...params,
  })
  const response = await fetch(`https://${site}.org/w/api.php?${search}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`status ${response.status}`)

  return (await response.json()).query ?? {}
}

// Without the tracking part. Only files on Commons are free to use.
function toCover(url) {
  const [cover] = (url ?? '').split('?')

  return /^https:\/\/\w+\.wikimedia\.org\/wikipedia\/commons\//.test(cover) &&
    cover.length <= MAX_URL
    ? [cover]
    : []
}

// The main photo of the Wikipedia article
async function findMainPhoto(text) {
  const { pages = [] } = await query('en.wikipedia', {
    generator: 'search',
    gsrsearch: text,
    gsrlimit: '1',
    prop: 'pageimages',
    piprop: 'thumbnail',
    pithumbsize: String(WIDTH),
  })

  // Some articles start with a map, which is never a JPEG
  return pages
    .flatMap(({ thumbnail }) => toCover(thumbnail?.source))
    .filter((cover) => /\.jpe?g$/i.test(cover) && !DULL.test(cover))
}

// The photos of the Wikivoyage travel guide
async function findGuidePhotos(text) {
  const { search = [] } = await query('en.wikivoyage', {
    list: 'search',
    srsearch: text,
    srlimit: '1',
  })

  if (search.length === 0) return []

  const { pages = [] } = await query('en.wikivoyage', {
    generator: 'images',
    titles: search[0].title,
    gimlimit: '50',
    prop: 'imageinfo',
    iiprop: 'url|size|mime',
    iiurlwidth: String(WIDTH),
  })

  return pages.flatMap(({ title, imageinfo }) => {
    const { mime, width, height, thumburl } = imageinfo?.[0] ?? {}
    const shape = width / height

    // Wide photos fit a cover. Maps and icons are other kinds of files.
    return mime === 'image/jpeg' &&
      width >= WIDTH &&
      shape > 1.2 &&
      shape < 2 &&
      !DULL.test(title)
      ? toCover(thumburl)
      : []
  })
}

// Returns image addresses, the best known photo first. Only the name of the
// place is sent.
export async function findPlacePhotos({ name, country }) {
  const text = [name, country].filter(Boolean).join(' ')
  const results = await Promise.allSettled([
    findMainPhoto(text),
    findGuidePhotos(text),
  ])

  if (results.every(({ status }) => status === 'rejected')) {
    throw new Error('Photos could not be loaded. Please try again.')
  }

  return [...new Set(results.flatMap(({ value }) => value ?? []))].slice(
    0,
    MAX_PHOTOS
  )
}

// A small version for choosing
export function getTileUrl(cover) {
  return cover.replace(`/${WIDTH}px-`, `/${TILE_WIDTH}px-`)
}

// The page with the photographer and licence, or null for other photos
export function getPhotoPage(cover) {
  const file = cover?.match(
    /^https:\/\/\w+\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?\w\/\w\w\/([^/]+)/
  )?.[1]

  return file ? `https://commons.wikimedia.org/wiki/File:${file}` : null
}
