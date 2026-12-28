// The two companies' investors and dated rounds, from the same files as the site.
export const PINK = '#ff8fb0', BLUE = '#8fb4ff', GOLD = '#ffcd78'
export function pairOf(atlas, evidence) {
  const names = new Map(atlas.companies.map((c) => [c.id, c.name.replace(/ \(.*/, '')])), inv = atlas.links.filter((l) => l.type === 'investment'), count = {}
  for (const l of inv) (count[l.from] ??= new Set()).add(l.to)
  const of = (id) => new Map(inv.filter((l) => l.to === id).map((l) => [l.from, new Set(evidence ? l.evidence.map((i) => evidence[i].roundId).filter(Boolean) : [])])), a = of('openai'), b = of('anthropic')
  const all = [...new Set([...a.keys(), ...b.keys()])].map((id) => ({ id, name: names.get(id), n: count[id].size, side: a.has(id) && b.has(id) ? 'both' : a.has(id) ? 'openai' : 'anthropic', rounds: new Set([...(a.get(id) ?? []), ...(b.get(id) ?? [])]) }))
  return { all, shared: all.filter((x) => x.side === 'both').sort((p, q) => q.n - p.n || p.name.localeCompare(q.name)) }
}
const sum = (s) => +/([\d.]+)B/.exec(s)?.[1]
export function roundsOf(atlas, id) {
  const out = []
  for (const p of atlas.series[id].valuation) {
    const same = p.roundId && out.find((o) => o.key === p.roundId), whole = p.roundId && atlas.fundingRounds[p.roundId], stage = whole && (whole.closed ?? whole.announced)
    if (same) { same.date = stage?.date ?? p.date; same.value = p.value; continue }
    out.push({ key: p.roundId ?? `${id}-${p.date}`, date: stage?.date ?? p.date, raised: stage ? sum(stage.amount) : p.raised && p.raised / 1e9, value: p.value })
  }
  return out
}
export const usd = (b) => (b >= 1000 ? `$${+(b / 1000).toFixed(2)}T` : b >= 1 ? `$${+b.toFixed(b < 10 ? 1 : 0)}B` : `$${Math.round(b * 1000)}M`)
