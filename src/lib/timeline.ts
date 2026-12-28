// Where a record goes on Compare's timeline. Records are dated by month, by year, or not at all, and the drawing must not claim more than that.
export interface Mark { /** Years, with the month as a fraction. */ from: number; to: number; exact: boolean; label: string }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Mar 2026" is a point. "2019" could be any day of that year, so it is the whole year. "No date" has no place. */
export function markOf(label: string): Mark | null {
  const found = /(?:\b([A-Z][a-z]{2})[a-z]* )?\b((?:19|20)\d\d)\b/.exec(label)
  if (!found) return null
  const year = +found[2]!, month = MONTHS.indexOf(found[1] ?? '')
  return month < 0 ? { from: year, to: year + 1, exact: false, label } : { from: year + (month + 0.5) / 12, to: year + (month + 0.5) / 12, exact: true, label }
}
/** The whole years the marks need, at least three so that one busy year is not stretched over the page. */
export function span(marks: Mark[]): { from: number; to: number } {
  if (!marks.length) return { from: 2020, to: 2027 }
  const to = Math.max(...marks.map((m) => (m.exact ? Math.floor(m.from) + 1 : m.to)))
  return { from: Math.min(to - 3, ...marks.map((m) => Math.floor(m.from))), to }
}
