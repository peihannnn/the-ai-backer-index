// Two companies and who backed them: one state for all three Compare pages, so they can only differ in how they look.
import { chartData } from '../chart-data.js'
import { dating, marks } from '../dates.js'
import { short } from './draw.svelte.js'
export class Pair {
  a = $state.raw(null); b = $state.raw(null); group = $state('both'); open = $state.raw(null); hot = $state.raw(null)
  constructor(atlas, evidence) {
    this.data = chartData(atlas, evidence); this.companies = this.data.companies; this.when = dating(atlas)
    const asked = new URLSearchParams(location.search); this.a = this.get(asked.get('a')) ?? this.get('openai'); this.b = this.get(asked.get('b')) ?? this.get('anthropic')
    if (this.a === this.b) this.b = this.companies.find((c) => c !== this.a)
  }
  get = (id) => this.companies.find((c) => c.id === id)
  first(tie) { return tie ? (marks(tie.records, this.when)[0] ?? { t: null, say: 'Date unknown' }) : null }
  // Everyone, earliest first investment first.
  all = $derived.by(() => [...new Set([...this.a.by.keys(), ...this.b.by.keys()])].map((i) => { const x = { i, id: i.id, name: short(i.name), a: this.first(this.a.by.get(i)), b: this.first(this.b.by.get(i)) }; return { ...x, side: x.a && x.b ? 'both' : x.a ? 'a' : 'b', since: Math.min(x.a?.t ?? 9999, x.b?.t ?? 9999) } }).sort((p, q) => p.since - q.since || q.i.backs.size - p.i.backs.size || p.name.localeCompare(q.name)))
  groups = $derived({ a: this.all.filter((x) => x.side === 'a'), both: this.all.filter((x) => x.side === 'both'), b: this.all.filter((x) => x.side === 'b') })
  now = $derived(this.hot ?? this.open)
  // Who of the shared ones came first into each company, where a date is known.
  lead = $derived(['a', 'b'].map((g) => { const list = this.groups.both.filter((x) => x[g].t !== null).sort((p, q) => p[g].t - q[g].t), tied = list.filter((x) => x[g].say === list[0][g].say); return list.length ? { g, x: list[0], more: tied.length - 1, say: list[0][g].say } : null }).filter(Boolean))
  says = (g) => (g === 'both' ? 'Shared' : `${this[g].name} only`)
  choose(a, b) { this.a = a; this.b = b; this.group = 'both'; this.open = this.hot = null; const q = new URLSearchParams(location.search); q.set('a', a.id); q.set('b', b.id); history.replaceState(null, '', `?${q}`) }
  pick(g) { this.group = g; this.open = this.hot = null }
}
