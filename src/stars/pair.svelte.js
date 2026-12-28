// The two companies on Compare and who backed them. The address holds what is chosen: #/compare/<a>/<b>?group=<left|right>&investor=<id>, and leftRecord or rightRecord for one record.
import { short } from './draw.svelte.js'
import { starData } from './data.js'
const GROUP = { left: 'a', right: 'b' }, NAME = { a: 'left', b: 'right' }
export class Pair {
  hot = $state.raw(null)
  constructor(atlas, evidence, place) { this.data = starData(atlas, evidence); this.companies = this.data.companies; this.place = place }
  get = (id) => this.data.all.get(id)
  a = $derived.by(() => this.get(this.place().left)); b = $derived.by(() => this.get(this.place().right))
  keys = $derived.by(() => ({ a: this.place().query.leftRecord, b: this.place().query.rightRecord }))
  // Everyone, earliest first investment first.
  all = $derived.by(() => this.a === this.b ? [] : [...new Set([...this.a.by.keys(), ...this.b.by.keys()])].map((i) => { const date = (c) => { const t = c.by.get(i); return t ? (t.first ?? { t: null, say: 'Date unknown' }) : null }, x = { i, id: i.id, name: short(i.name), a: date(this.a), b: date(this.b) }; return { ...x, side: x.a && x.b ? 'both' : x.a ? 'a' : 'b', since: Math.min(x.a?.t ?? 9999, x.b?.t ?? 9999) } }).sort((p, q) => p.since - q.since || q.i.backs.size - p.i.backs.size || p.name.localeCompare(q.name)))
  groups = $derived({ a: this.all.filter((x) => x.side === 'a'), both: this.all.filter((x) => x.side === 'both'), b: this.all.filter((x) => x.side === 'b') })
  open = $derived.by(() => this.all.find((x) => x.id === this.place().query.investor) ?? null)
  /** An investor the address names that is not in this comparison. */
  lost = $derived.by(() => { const id = this.place().query.investor; return id && !this.open ? (this.get(id)?.name ?? '?') : null })
  group = $derived.by(() => this.open?.side ?? GROUP[this.place().query.group] ?? 'both')
  now = $derived(this.hot ?? this.open)
  // Who of the shared ones came first into each company, where a date is known.
  lead = $derived(['a', 'b'].map((g) => { const list = this.groups.both.filter((x) => x[g].t !== null).sort((p, q) => p[g].t - q[g].t), tied = list.filter((x) => x[g].say === list[0][g].say); return list.length ? { g, x: list[0], more: tied.length - 1, say: list[0][g].say } : null }).filter(Boolean))
  says = (g) => (g === 'both' ? 'Shared' : `${this[g].name} only`)
  #go(a, b, q = {}) { const s = new URLSearchParams(Object.entries(q).filter(([, v]) => v)); this.hot = null; location.hash = `#/compare/${a.id}/${b.id}${s.size ? `?${s}` : ''}` }
  choose(a, b) { this.#go(a, b, { investor: this.open && (a.by.has(this.open.i) || b.by.has(this.open.i)) ? this.open.id : null }) }
  swap() { this.#go(this.b, this.a, { investor: this.open?.id, group: this.open ? null : { a: 'right', b: 'left' }[this.group], leftRecord: this.keys.b, rightRecord: this.keys.a }) }
  pick(g) { this.#go(this.a, this.b, { group: NAME[g] }) }
  tell(x) { this.#go(this.a, this.b, x ? { investor: x.id } : { group: NAME[this.group] }) }
}
