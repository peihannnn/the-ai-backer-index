// Step 3: apply the review, merge every source, lay out the map, write the
// two files the site loads.
import { checkEvidence, fingerprint } from '../src/lib/evidence.ts'
import { recordKey } from '../src/lib/explore.js'
import fs from 'node:fs'
import { csvParse } from 'd3-dsv'
import { wordRegex } from './classify.mjs'
import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force'
const text = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8')
const json = (p) => JSON.parse(text(p))
const { companies: found, evidence: collected, sentences } = json('./cache/evidence.json')
// Sentences taken in from a later refresh: newer words stand where the old ones stood, and new sentences come after them all.
const later = json('./later.json').records, newer = new Map(later.map((e) => [e.was, e])), have = new Set(collected.map((e) => e.key))
const raw = [...collected.map((e) => newer.get(e.key) ?? e), ...later.filter((e) => !have.has(e.was) && !have.has(e.key))]
const { facts, labels } = json('./cache/wikidata.json')
const { rejected, fixed, repaired, years, notInvestors, rounds: sameRound, standings, rewritten, deletedPages, unconfirmed } = json('./corrections.json')
const labelOf = (q) => labels[q]?.label ?? facts[q]?.label ?? null

const EUROPE = new Set(['United Kingdom', 'France', 'Germany', 'Netherlands', 'Kingdom of the Netherlands', 'Sweden', 'Norway', 'Denmark', 'Finland', 'Spain', 'Italy', 'Poland', 'Switzerland', 'Belgium', 'Austria', 'Ireland', 'Estonia', 'Czech Republic', 'Ukraine', 'Portugal', 'Luxembourg', 'Romania', 'Greece'])
const regionOf = (c) => (!c ? 'Unknown' : c === 'United States' ? 'US' : /China|Hong Kong/.test(c) ? 'China' : EUROPE.has(c) ? 'Europe' : 'Elsewhere')
// Many records have no country, but the description says "American company".
const SAYS = [[/\bAmerican\b|United States|California|\bUS\b/, 'United States'], [/\bChinese\b|\bChina\b/, 'China'], [/\bBritish\b|\bUK\b|London/, 'United Kingdom'], [/\bFrench\b/, 'France'], [/\bGerman\b/, 'Germany'], [/\bIsraeli?\b/, 'Israel'], [/\bCanad/, 'Canada'], [/\bIndian?\b/, 'India'], [/\bJapan/, 'Japan'], [/\bKorean?\b/, 'South Korea'], [/\bSwed/, 'Sweden'], [/\bSwiss\b/, 'Switzerland'], [/\bDutch\b/, 'Netherlands'], [/Singapore/, 'Singapore'], [/Emirat|Abu Dhabi/, 'United Arab Emirates'], [/Saudi/, 'Saudi Arabia'], [/\bNorweg/, 'Norway']]
const articles = json('./cache/articles.json')
function countryFromText(c) {
  const intro = (articles[c.title]?.text ?? '').replace(/\{\{[\s\S]*?\n\}\}/g, '').match(/'''[\s\S]{0,350}/)?.[0] ?? ''
  for (const t of [facts[c.qid]?.description ?? '', intro]) { const hit = SAYS.map(([r, n]) => [t.search(r), n]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0])[0]; if (hit) return hit[1] }
  return null
}
const COUNTRY = { "People's Republic of China": 'China', 'Kingdom of the Netherlands': 'Netherlands' }
const byId = new Map(found.map((c) => {
  const f = facts[c.qid], claim = (p) => f?.claims[p] ?? []
  const country = labelOf(claim('P17')[0]) ?? labelOf(labels[claim('P159')[0]]?.country) ?? countryFromText(c)
  return [c.id, {
    id: c.id, name: c.name, group: c.group, names: c.names, description: f?.description ?? null,
    country: COUNTRY[country] ?? country, region: regionOf(country), city: labelOf(claim('P159')[0]),
    founded: claim('P571')[0]?.match(/\d{4}/)?.[0] ?? null, founders: claim('P112').map(labelOf).filter(Boolean),
    wiki: deletedPages[c.title] ? null : `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(c.title.replace(/ /g, '_'))}&oldid=${c.revid}`,
  }]
}))

// Companies the first step could only file under "Other AI", sorted by hand.
for (const { company, group } of csvParse(text('./manual/groups.csv'))) byId.get(company).group = group

// What the company itself said about a round, once per stage. A round can be announced at one size and close at another.
const host = (url) => new URL(url).hostname.replace(/^www\./, ''), citing = (url, date, gives) => ({ url, title: '', publisher: host(url), date, gives })
const fundingRounds = {}
for (const { id, stage, source, ...s } of csvParse(text('./manual/round_stages.csv'))) (fundingRounds[id] ??= {})[stage] = { ...s, source: citing(source, s.date, 'the round figures') }
// What one investor put into such a round, and on what terms.
const parts = new Map(csvParse(text('./manual/contributions.csv')).map((p) => [`${p.from}|${p.round}`, p]))
// What was paid since, instalment by instalment. These belong to the one investment they pay for: they are never records or rounds of their own.
const paid = Object.groupBy(csvParse(text('./manual/instalments.csv')), (p) => `${p.from}|${p.round}`)
const billions = (sum) => Math.round(+sum.match(/^\$([\d.]+)B$/)[1] * 1000)
function completionOf(key, part) {
  const list = paid[key] ?? []
  if (!part.completed) { if (list.length) throw new Error(`Instalments without a completion: ${key}`); return null }
  if (list.reduce((s, p) => s + billions(p.amount), 0) !== billions(part.completed)) throw new Error(`The instalments do not add up to ${part.completed}: ${key}`)
  return { status: 'completed', amount: part.completed, date: part.completed_by, instalments: list.map(({ amount, when }) => ({ amount, when })) }
}
// Adds what we know beyond the words of a record. Its own words and citations are never changed.
function explain(e, id, stage) {
  const round = fundingRounds[id]?.[stage], part = parts.get(`${e.from}|${id}`), support = []
  if (round) { e.stage = stage; support.push(round.source) }
  if (part) { e.contribution = { status: part.status, ...(part.condition && { condition: part.condition }) }; if (part.detail) e.detail = part.detail; support.push(citing(part.source, part.source_date, part.detail ? 'the condition' : 'the amount'))
    const latest = completionOf(`${e.from}|${id}`, part), list = paid[`${e.from}|${id}`] ?? []
    if (latest) { e.latest = latest; support.push(...list.toReversed().map((p, i) => citing(p.source, p.source_date, i ? 'an instalment' : 'the completion'))) }
  }
  addSupport(e, support)
}
function addSupport(e, list) {
  const known = new Set(e.cited.map((c) => c.url)), more = list.filter((c) => !known.has(c.url) && known.add(c.url))
  if (more.length) e.support = [...(e.support ?? []), ...more]
}

// 1. Reviewed quotes.
const evidence = [], seen = new Set()
for (const e of raw) {
  if (rejected[e.key] || seen.has(e.key)) continue
  seen.add(e.key)
  const fix = fixed[e.key] ?? {}
  const [from, to] = fix.flip ? [e.to, e.from] : [e.from, e.to]
  const cited = e.cited.filter((c) => /^https?:\/\//.test(c.url)).map((c) => ({ url: c.url, title: c.title, publisher: c.publisher, date: c.date }))
  const round = sameRound[e.key]
  evidence.push({ type: fix.type ?? e.type, from, to, year: years[e.key] ? years[e.key].year : e.year, reported: e.reported, quote: e.quote, cited, ...(round && { roundId: round.id }),
    page: e.article, pageUrl: `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(e.article.replace(/ /g, '_'))}&oldid=${e.revid}` })
  const made = evidence.at(-1), { standing, contribution, detail, source, source_date, gives } = standings[e.key] ?? {}
  if (round?.stage) explain(made, round.id, round.stage)
  Object.assign(made, standing && { standing }, contribution && { contribution }, detail && { detail })
  if (source) addSupport(made, [citing(source, source_date, gives)])
  // Its own kind of tie, so that nothing that counts investments can count it. The address stays the same.
  const doubt = unconfirmed[e.key]
  if (doubt) { Object.assign(made, { key: recordKey(made), type: 'unconfirmed', detail: doubt.detail }); addSupport(made, [citing(doubt.source, doubt.source_date, doubt.gives)]) }
  // The page it quoted is gone. Our own note takes its place, from a source we have read, under the address people may have shared.
  const again = rewritten[e.key]
  if (again) evidence[evidence.length - 1] = { key: recordKey(made), type: made.type, from: made.from, to: made.to, year: made.year, reported: false, note: again.note, date: again.date, round: again.round, ...(again.detail && { detail: again.detail }), cited: [{ ...citing(again.source, again.date), title: again.title }] }
}
const reviewed = evidence.length, replaced = Object.keys(rewritten).length
if (evidence.some((e) => deletedPages[e.page]) || evidence.filter((e) => e.key).length !== replaced + Object.keys(unconfirmed).length) throw new Error('A record still quotes a deleted page, or a rewritten or unconfirmed one was not found.')

// 2. Funding rows checked by hand in version 1. They have a source but no quote.
const SAME = { xai: 'xai-spacexsi', moonshot: 'moonshot-ai-kimi', zhipu: 'zhipu-z-ai', mistral: 'mistral-ai', 'andreessen-horowitz': 'andreessen-horowitz', fidelity: 'fidelity-investments', 'd-e-shaw-ventures': 'd-e-shaw-co', coatue: 'coatue-management', dragoneer: 'dragoneer-investment-group', altimeter: 'altimeter-capital', iconiq: 'iconiq-capital', ivp: 'institutional-venture-partners', lightspeed: 'lightspeed-venture-partners', hillhouse: 'hillhouse-investment', micron: 'micron-technology', temasek: 'temasek', 'jane-street': 'jane-street-capital' }
const known = new Map()
for (const c of byId.values()) for (const n of [c.name, ...c.names]) known.set(n.toLowerCase(), c.id)
const manualNames = new Map(csvParse(text('./manual/funders.csv')).map((f) => [f.id, f.name]))
const resolve = (id) => {
  if (byId.has(id)) return id
  if (byId.has(SAME[id])) return SAME[id]
  const name = manualNames.get(id)
  if (known.has(name?.toLowerCase())) return known.get(name.toLowerCase())
  if (!name) throw new Error(`Unknown id in manual data: ${id}`)
  byId.set(id, { id, name, group: 'Investors', names: [name], description: null, country: null, region: 'Unknown', city: null, founded: null, founders: [], wiki: null })
  return id
}
const TYPE = { funding: 'investment' }
for (const t of csvParse(text('./manual/ties.csv'))) {
  const role = t.type === 'funding' ? `${t.role}, ${t.round}${t.amount ? `: ${t.amount}` : ''}` : t.role
  const to = resolve(t.to), cite = (url, date) => ({ url, title: '', publisher: new URL(url).hostname.replace(/^www\./, ''), date })
  // When one report gives the amount and another says the round closed, both are kept, each with its own date.
  const cited = t.closing_source ? [{ ...cite(t.source, t.source_date), gives: 'the amount' }, { ...cite(t.closing_source, t.date), gives: 'the closing' }] : [cite(t.source, t.date)]
  evidence.push({ type: TYPE[t.type] ?? t.type, from: resolve(t.from), to, year: +t.date.slice(0, 4) || null, reported: t.status === 'reported', note: role, cited, ...(t.closing_source && { date: t.date }), ...(t.type === 'funding' && t.date && { roundId: `${to}/${t.round.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` }) })
  const made = evidence.at(-1), stage = Object.entries(fundingRounds[made.roundId] ?? {}).find(([, s]) => s.date === t.date)?.[0]
  if (stage) explain(made, made.roundId, stage)
  else if (t.role === 'Prior commitment' && t.amount) made.contribution = { status: 'committed' }
}
const manual = evidence.length - reviewed

// Step 2 misses investors that have no Wikipedia article, or that come late in a long list. Find them in the quotes it kept.
const investors = [...byId.values()].filter((c) => c.group === 'Investors' && c.name.length > 3), articled = new Set(found.map((f) => f.id))
const funded = new Set(evidence.filter((e) => e.type === 'investment').map((e) => `${e.from}|${e.to}`))
const named = new Set(evidence.map((e) => `${e.from}|${e.to}|${e.quote}`))
for (const e of evidence.slice(0, reviewed).filter((e) => e.quote)) for (const c of investors) {
  const key = `${c.id}|${e.to}|${e.quote}`
  if (e.type !== 'investment' || c.id === e.to || named.has(key) || (articled.has(c.id) && funded.has(`${c.id}|${e.to}`)) || notInvestors[`${c.id}|${e.to}`] || !wordRegex(c.name).test(e.quote)) continue
  named.add(key)
  // The terms of one investor's money say nothing about another's.
  const { contribution, detail, latest, ...shared } = e
  evidence.push({ ...shared, from: c.id })
}
const extra = evidence.filter((e) => e.quote).length + replaced - reviewed

// 3. Wikidata's own records of funders and parent companies.
const byQid = new Map(found.map((c) => [c.qid, c.id]))
const add = (type, from, to, note, qid) => {
  if (from && to && from !== to) evidence.push({ type, from, to, year: null, reported: false, note, cited: [{ url: `https://www.wikidata.org/wiki/${qid}`, title: '', publisher: 'Wikidata', date: '' }] })
}
for (const c of found) {
  const f = facts[c.qid]?.claims; if (!f) continue
  for (const q of new Set(f.P8324)) add('investment', byQid.get(q), c.id, 'Listed as a funder', c.qid)
  for (const q of new Set(f.P749)) add('ownership', byQid.get(q), c.id, 'Listed as the parent company', c.qid)
}
// 4. Our own notes on rounds we looked up later. Last, so no other record moves. A round's size is never written as one investor's part.
for (const n of csvParse(text('./manual/notes.csv'))) {
  if (!byId.has(n.from) || !byId.has(n.to)) throw new Error(`Unknown company in notes.csv: ${n.from} > ${n.to}`)
  evidence.push({ type: 'investment', from: n.from, to: n.to, year: +n.date.slice(0, 4), reported: false, note: n.note, date: n.date, round: { name: n.round, total: n.total }, ...(n.detail && { detail: n.detail }), cited: [{ ...citing(n.source, ''), title: n.title }], ...(n.support && { support: [citing(n.support, n.support_date, n.support_gives)] }) })
}
// 5. Investors that every step above missed, found by reading all the investment quotes: firms the sentence names in short ("Lightspeed"), and firms with no entry of their own.
// Each one has to be named in a quote we already hold. A name is given only for a firm that is new here.
const missed = evidence.length
for (const { company, investor, name, words } of csvParse(text('./manual/named.csv'))) {
  if (!byId.has(company) || byId.has(investor) !== !name) { if (!byId.has(company) || !name || byId.get(investor).name !== name) throw new Error(`Unknown or doubled name in named.csv: ${investor} > ${company}`) }
  if (name && !byId.has(investor)) byId.set(investor, { id: investor, name, group: 'Investors', names: [name], description: null, country: null, region: 'Unknown', city: null, founded: null, founders: [], wiki: null })
  if (evidence.some((e) => e.type === 'investment' && e.from === investor && e.to === company)) throw new Error(`${investor} is already an investor in ${company}`)
  const said = [...new Map(evidence.slice(0, missed).filter((e) => e.type === 'investment' && e.to === company && e.quote && wordRegex(words).test(e.quote)).map((e) => [e.quote, e])).values()]
  if (!said.length) throw new Error(`No quote names ${words} as an investor in ${company}`)
  // The terms of one investor's money say nothing about another's.
  for (const { contribution, detail, latest, key, ...shared } of said) evidence.push({ ...shared, from: investor })
}
const byHand = evidence.length - missed, quotes = evidence.filter((e) => e.quote).length
console.log(`${reviewed} reviewed quotes, ${extra} more investors named in them + ${manual} hand-checked rows + ${missed - reviewed - extra - manual} Wikidata records and later notes + ${byHand} investors read out of the quotes`)

// Investments whose own words give no year, dated from another source. Only the records that say these words are dated: a list of all investors to date stays undated.
for (const d of csvParse(text('./manual/dates.csv'))) {
  const list = evidence.filter((e) => e.type === 'investment' && e.to === d.company && (!d.investor || e.from === d.investor) && (e.quote ?? e.note).includes(d.says))
  if (!list.length || list.some((e) => e.year)) throw new Error(`Nothing to date, or dated already: ${d.investor} > ${d.company}`)
  for (const e of list) { e.year = +d.year; addSupport(e, [citing(d.source, d.source_date, d.gives)]) }
}

// A record's address is made from its words. One whose words were repaired keeps the address people may have shared.
for (const [now, was] of Object.entries(repaired)) {
  const list = evidence.filter((e) => e.quote === now)
  if (!list.length) throw new Error(`No record has the repaired quote: ${now}`)
  for (const e of list) e.key = recordKey({ ...e, quote: was })
}

// Citations that no longer open, or no longer show the fact. The citation itself stays as it was: an archived copy goes beside it, or another source after it. One that never showed the fact is dropped.
const checked = new Map(csvParse(text('./manual/citations.csv')).map((c) => [c.url, c])), met = new Set()
for (const e of evidence) {
  const known = e.cited.map((c) => checked.get(c.url)).filter(Boolean)
  if (!known.length) continue
  for (const c of known) met.add(c.url)
  e.cited = e.cited.filter((c) => !checked.get(c.url)?.drop).map((c) => ({ ...c, ...(checked.get(c.url)?.archive && { archive: checked.get(c.url).archive }) }))
  addSupport(e, known.filter((c) => c.source).map((c) => citing(c.source, c.source_date, c.gives)))
}
for (const url of checked.keys()) if (!met.has(url)) throw new Error(`No record cites ${url}`)

// One line per pair and type, however many pieces of evidence support it.
const TWO_WAY = new Set(['partnership', 'rival', 'legal'])
const links = new Map()
evidence.forEach((e, i) => {
  if (TWO_WAY.has(e.type) && e.from > e.to) [e.from, e.to] = [e.to, e.from]
  const key = `${e.type}|${e.from}|${e.to}`
  if (!links.has(key)) links.set(key, { type: e.type, from: e.from, to: e.to, evidence: [] })
  links.get(key).evidence.push(i)
  // Shared addresses call it an investment. This is how the site knows which record they mean.
  if (e.type === 'unconfirmed') (links.get(key).moved ??= []).push(recordKey(e))
})

// Epoch AI: valuations and revenue over time.
const EPOCH = { OpenAI: 'openai', Anthropic: 'anthropic', xAI: 'xai-spacexsi', 'Mistral AI': 'mistral-ai', Cohere: 'cohere', DeepSeek: 'deepseek', 'Moonshot AI': 'moonshot-ai-kimi', MiniMax: 'minimax', 'Z.ai (Zhipu)': 'zhipu-z-ai' }
const series = {}
const src = (r) => [r['Source 1'], r['Source 2']].map((u) => u?.trim()).find((u) => /^https?:/.test(u)) ?? null
const usable = (r) => EPOCH[r.Company] && r.Confidence !== 'Uncertain' && !/true|yes|checked/i.test(r['Exclude from graph view'] ?? '') && src(r)
for (const r of csvParse(text('./cache/epoch_funding_rounds.csv'))) {
  if (!usable(r) || r.Status !== 'Closed' || !r['Close date'] || !+r['Valuation (post-money)']) continue
  ;((series[EPOCH[r.Company]] ??= {}).valuation ??= []).push({ date: r['Close date'], value: +r['Valuation (post-money)'], raised: +r['Funding (equity)'] || null, name: r.Id, source: src(r) })
}
for (const r of csvParse(text('./cache/epoch_revenue_reports.csv'))) {
  if (!usable(r) || !/Full company/i.test(r.Scope || 'Full company') || !+r['Annualized revenue (USD)'] || !r.Date) continue
  ;((series[EPOCH[r.Company]] ??= {}).revenue ??= []).push({ date: r.Date, value: +r['Annualized revenue (USD)'], source: src(r) })
}
// Figures whose source is gone, traced to one that still opens. A figure that turns out not to be what it says is left out, and the page says so.
for (const f of csvParse(text('./manual/series_sources.csv'))) {
  const list = series[f.company][f.measure], at = list.findIndex((p) => p.date === f.date)
  if (at < 0) throw new Error(`No ${f.measure} figure for ${f.company} on ${f.date}`)
  if (f.left_out) { list.splice(at, 1); ((series[f.company].leftOut ??= {})[f.measure] ??= []).push(f.left_out) }
  else Object.assign(list[at], { source: f.source, gives: f.gives })
}
const rounds = Object.fromEntries(csvParse(text('./manual/rounds.csv')).map(({ id, ...r }) => [id, r]))
// Which round a dated figure is about, read from both sources. A figure without a round id stands on its own: a matching month proves nothing.
for (const f of csvParse(text('./manual/figure_rounds.csv'))) {
  const figure = series[f.company]?.valuation?.find((p) => p.date === f.date) ?? (rounds[f.company]?.date === f.date ? rounds[f.company] : null)
  if (!figure || !f.round_id.startsWith(`${f.company}/`) || !f.why) throw new Error(`No figure, round or reason: ${f.company} on ${f.date}`)
  // A misspelt id would list one round twice. Only a figure marked "alone" may have an id that no record shares.
  if (evidence.some((e) => e.roundId === f.round_id) === (f.alone === 'yes')) throw new Error(`Records and figure disagree about the round ${f.round_id}`)
  figure.roundId = f.round_id
  // happened: the day it was announced, where the dataset has it wrong.
  if (f.happened) figure.date = f.happened
}

for (const s of Object.values(series)) for (const k of ['valuation', 'revenue']) s[k]?.sort((a, b) => a.date.localeCompare(b.date))

// Fixed map positions, worked out once so every visitor sees the same map.
const linked = [...links.values()]
const partners = new Map()
for (const l of linked) for (const [a, b] of [[l.from, l.to], [l.to, l.from]]) partners.set(a, (partners.get(a) ?? new Set()).add(b))
const nodes = [...partners.keys()].sort().map((id) => ({ id, degree: partners.get(id).size }))
const radius = (d) => 3 + Math.sqrt(d) * 1.9
// Each category has its own area of the map; links pull companies towards each other.
const HOME = { 'Model labs': [0, 0], Investors: [-520, 60], 'Big tech': [380, -240], 'Chips & hardware': [560, 40], 'Cloud & data': [380, 300], Applications: [-40, 400], 'Robotics & vehicles': [-330, -370], 'Other AI': [40, -380] }
forceSimulation(nodes)
  .force('link', forceLink(linked.map((l) => ({ source: l.from, target: l.to }))).id((d) => d.id).distance(46).strength((l) => 0.12 / Math.min(l.source.degree, l.target.degree)))
  .force('charge', forceManyBody().strength((d) => -50 - d.degree * 5))
  .force('x', forceX((d) => HOME[byId.get(d.id).group][0]).strength(0.22)).force('y', forceY((d) => HOME[byId.get(d.id).group][1]).strength(0.22))
  .force('collide', forceCollide((d) => radius(d.degree) + 5)).stop().tick(500)
for (const n of nodes) Object.assign(byId.get(n.id), { x: Math.round(n.x), y: Math.round(n.y), degree: n.degree })

const errors = []
for (const e of evidence) {
  if (!byId.has(e.from) || !byId.has(e.to)) errors.push(`Unknown company: ${e.from} / ${e.to}`)
  if (!e.quote && !e.cited.length) errors.push(`No evidence: ${e.from} / ${e.to}`)
  if (e.stage && !fundingRounds[e.roundId]?.[e.stage]) errors.push(`A stage without a source: ${e.from} / ${e.to}`)
  if (e.quote && !e.pageUrl) errors.push(`Quote without a page: ${e.quote.slice(0, 60)}`)
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1) }
const companies = [...byId.values()].map((c) => ({ ...c, degree: c.degree ?? 0 }))
const stats = { companies: companies.length, linked: nodes.length, pairs: new Set(linked.map((l) => [l.from, l.to].sort().join('|'))).size, evidence: evidence.length, quotes, kept: reviewed, replaced, named: extra + byHand, manual: missed - reviewed - extra, sentences, reviewed: raw.length, rejected: Object.keys(rejected).length, relabelled: Object.keys(fixed).length, collected: '2026-12-22' }
const out = (f, d) => { fs.writeFileSync(new URL(`../public/data/${f}`, import.meta.url), JSON.stringify(d)); return `${f} ${(JSON.stringify(d).length / 1024).toFixed(0)} KB` }
checkEvidence(linked, evidence)
console.log(out('atlas.json', { stats, companies, links: linked, series, rounds, fundingRounds, evidenceVersion: fingerprint(JSON.stringify(evidence)) }), '|', out('evidence.json', evidence))
console.log(stats)
const by = {}; for (const l of linked) by[l.type] = (by[l.type] ?? 0) + 1; console.log(by)
console.log('Most connected:', nodes.sort((a, b) => b.degree - a.degree).slice(0, 14).map((n) => `${n.id} ${n.degree}`).join(', '))
console.log('Regions:', companies.reduce((o, c) => ({ ...o, [c.region]: (o[c.region] ?? 0) + 1 }), {}))
for (const [id, s] of Object.entries(series)) console.log(id, 'valuations', s.valuation?.length ?? 0, 'latest', s.valuation?.at(-1)?.date, s.valuation?.at(-1)?.value / 1e9, '| revenue', s.revenue?.length ?? 0, s.revenue?.at(-1)?.date, s.revenue?.at(-1)?.value / 1e9)
