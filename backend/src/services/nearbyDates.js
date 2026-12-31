const MS_PER_DAY = 24 * 60 * 60 * 1000
export const NEARBY_DAYS = 3
// In days, closest first
const SHIFTS = [-1, 1, -2, 2, -3, 3]

export const addDays = (date, amount) =>
  new Date(Date.parse(date) + amount * MS_PER_DAY).toISOString().slice(0, 10)

// The same number of days, moved earlier or later, but never into the past
export function getOtherDates({ start, end }) {
  const today = new Date().toISOString().slice(0, 10)

  return SHIFTS.map((shift) => ({
    start: addDays(start, shift),
    end: end && addDays(end, shift),
  })).filter((dates) => dates.start >= today)
}

// Searches the dates asked for, and the days around them when nothing is found
// or when the user wants to compare.
// - search({ start, end }) returns a list
// - searchOthers({ start, end }, isEmpty) returns [{ dates, list }], closest
//   dates first. isEmpty is whether the dates asked for have nothing.
// - getPrice(item) is only for finding the cheapest
// - prefersAsked keeps the dates asked for whenever they have something, and
//   only compares the others
// Returns the best dates with their list, and `compared` with all dates that
// were checked, or null when no others were.
export async function searchNearby({
  dates,
  wantsNearby,
  prefersAsked = false,
  search,
  searchOthers,
  getPrice,
}) {
  const list = await search(dates)
  if (list.length > 0 && !wantsNearby) return { dates, list, compared: null }

  // Null when that search is not answering, which isn't the same as nothing
  const others = await searchOthers(dates, list.length === 0).catch(() => null)
  if (!others?.length) return { dates, list, compared: null }

  const all = [{ dates, list }, ...others].map((option) => ({
    ...option,
    lowest: Math.min(...option.list.map(getPrice)),
  }))
  const available = all.filter((option) => option.list.length > 0)

  // The closest dates, or the cheapest when the user wants to compare
  const best =
    wantsNearby && !(prefersAsked && list.length > 0)
    ? available.toSorted((a, b) => a.lowest - b.lowest)[0]
    : available[0]

  return {
    dates: best?.dates ?? dates,
    list: best?.list ?? [],
    compared: all.map(({ dates, list, lowest }) => ({
      ...dates,
      found: list.length,
      ...(list.length > 0 && { lowestPrice: lowest }),
    })),
  }
}

// What the AI is told when there is nothing at all
export function describeNothing(what, asked, { compared }) {
  return compared
    ? `No ${what} were found for ${JSON.stringify(asked)}, or for the other dates that were checked: ${JSON.stringify(compared.slice(1).map(({ start, end }) => ({ start, end })))}.`
    : `No ${what} were found for ${JSON.stringify(asked)}. No other dates were checked, so offer to try some.`
}

// What the AI is told about the dates that were compared
export function describeCompared({ dates, compared }, asked, what) {
  if (!compared) return ''

  const [first] = compared
  const hadNothing = first.found === 0
  const isAsked = dates.start === first.start && dates.end === first.end
  const table = `Dates that were checked, with the lowest price: ${JSON.stringify(compared)}.`

  return hadNothing
    ? ` Nothing was found for the dates asked, ${JSON.stringify(asked)}, so the app also checked other dates. ${table} The ${what} are for ${JSON.stringify(dates)}. In "reply", first say that the user's own dates had nothing, then which dates these are for, and name other dates that also work.`
    : ` ${table} The ${what} are for ${isAsked ? 'the dates asked for' : 'the cheapest dates'}, ${JSON.stringify(dates)}. In "reply", say so and compare with the other dates.`
}
