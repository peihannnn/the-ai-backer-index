// When an investment happened, as exactly as the site's own files say: a day, a month, or only a year.
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const at = (d) => { const [y, m, day] = d.split('-').map(Number); return y + (m - 1 + ((day || 15) - 1) / 31) / 12 }
export function dating(atlas) {
  const figures = new Map(Object.values(atlas.series).flatMap((s) => s.valuation ?? []).filter((p) => p.roundId).map((p) => [p.roundId, p.date]))
  return (r) => {
    const whole = atlas.fundingRounds[r.roundId], named = /-(january|february|march|april|may|june|july|august|september|october|november|december)-(\d{4})$/.exec(r.roundId ?? '')
    const exact = r.date ?? (whole && (whole[r.stage] ?? whole.closed ?? whole.announced)?.date) ?? figures.get(r.roundId) ?? (named && `${named[2]}-${String(MONTHS.indexOf(named[1]) + 1).padStart(2, '0')}`)
    if (exact) return { t: at(exact), key: r.roundId ?? exact, say: new Date(`${exact.slice(0, 7)}-15T12:00`).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }), exact: true }
    return r.year ? { t: r.year + 0.5, key: `y${r.year}`, say: String(r.year), exact: false } : null
  }
}
// One mark per round. A record that gives only a year adds nothing beside a dated one from that year.
export function marks(records, when) {
  const all = [...new Map(records.map(when).filter(Boolean).map((d) => [d.key, d])).values()], years = new Set(all.filter((d) => d.exact).map((d) => Math.floor(d.t)))
  return all.filter((d) => d.exact || !years.has(Math.floor(d.t))).sort((a, b) => a.t - b.t)
}
