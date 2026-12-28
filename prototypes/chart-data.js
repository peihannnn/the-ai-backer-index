// The star chart's data: the site's own files, plus what a full reading of its 414 investments on December 28, 2026 showed was missing.
// Nothing here is taken on trust. Every added investor has to be named in a quotation the site already holds, or this throws.

// The build step looks for full official names, so it missed short ones ("Lightspeed") and firms without an entry of their own.
// A plain name is a firm as the quotation writes it. [id, words] is an investor we already have, and how the quotation names it.
const LS = ['lightspeed-venture-partners', 'Lightspeed'], IC = ['iconiq-capital', 'ICONIQ'], JS = ['jane-street-capital', 'Jane Street'], SI = ['sinovation-ventures', 'Sinovation'], as = (name, words) => [name, words, true]
const NAMED = {
  '1x-technologies': ['Sandwater', 'Alliance Ventures', 'Skagerak Capital', 'EQT Ventures', 'Nistad Group'], 'adaptive-ml': [IC, 'Motier Ventures'], 'agility-robotics': ['DCVC', 'Playground Global'],
  'ai-foundation': ['You & Mr Jones', 'Endeavor'], 'anduril-industries': ['Valor Equity Partners', '1789 Capital'], 'astera-labs': ['Atreides Management', 'Sutter Hill Ventures', 'Valor Equity Partners', 'Venturetech Alliance'],
  baichuan: ['Shunwei Capital'], braintrust: [IC], canva: ['Blackbird Ventures', 'Felicis Ventures'], 'cognition-ai': [LS, 'Avenir'], cohere: ['Fujitsu', 'Inovia Capital'], 'contextual-ai': ['HSBC Ventures', 'Bain Capital Ventures', 'Greycroft', 'SV Angel'],
  coreweave: [JS, 'Macquarie Capital'], dataiku: ['Stripes', 'Battery Ventures', 'Dawn Capital', 'FirstMark Capital', IC], decart: ['Zeev Ventures'], digitalocean: ['Access Industries'], dji: ['New China Life Insurance', 'New Horizon Capital'],
  duolingo: ['Union Square Ventures'], 'element-ai': [as('DCVC', 'Data Collective')], elevenlabs: [IC, 'World Innovation Lab', 'Endeavor Catalyst Fund', 'Lunate', 'Deutsche Telekom', 'LG Technology Ventures', 'HubSpot Ventures', 'NTT Docomo Ventures', 'RingCentral Ventures'],
  eudia: ['Floodgate', 'Sierra Ventures'], 'figure-ai': ['Macquarie Capital', 'Parkway Venture Capital'], 'furhat-robotics': ['LocalGlobe'], 'glean-technologies': [LS, 'Slack Fund'], harmonic: ['Paradigm'],
  harvey: [['gv', 'GV'], 'EQT', 'WndrCo', 'Conviction', 'SV Angel', 'Diffusion Capital Partners'], heygen: ['Conviction', 'Bond Capital'], humane: ['Solstice', 'LG', 'Volvo'], 'insilico-medicine': ['Eight Roads Ventures', 'WuXi AppTec', SI, 'Lilly Asia Ventures', 'Pavilion Capital', 'BOLD Capital'],
  lightricks: ['Goldman Sachs', 'ClalTech', 'Hanaco Venture Capital', 'Harel Insurance and Finance', 'Greycroft', 'Migdal Insurance', 'Altshuler Shaham', 'Shavit Capital'], llamaindex: ['KPMG'], manus: ['Old Friendship Capital'], 'mistral-ai': ['JCDecaux'], modelbest: ['Zhihu'],
  momenta: ['General Motors', 'GGV Capital', 'Blue Lake Capital', 'Shunwei Capital', 'Cathay Capital'], multiverse: ['StepStone Group', 'Founders Circle Capital'], nuro: ['Gaorong Capital'], 'parallel-web-systems': [as('Terrain Capital', 'Terrain')],
  'physical-intelligence': [LS, ['sequoia-capital', 'Sequoia'], 'Bond Capital', 'Avenir'], 'pony-ai': ['Morningside Venture Capital', 'Legend Capital', 'Hongtai Capital', 'Legend Star', 'Puhua Capital', 'Polaris Capital', 'DCM Ventures', 'Comcast Ventures', 'Silicon Valley Future Capital'],
  'poolside-ai': ['Bain Capital', 'eBay'], 'prime-intellect': ['Radical Ventures'], 'reflection-ai': ['Citigroup', '1789 Capital'], 'safe-superintelligence': ['SV Angel'], 'sakana-ai': ['Mitsubishi UFJ', 'SMBC', 'Mizuho', 'Itochu', 'KDDI', 'Nomura'], 'sarvam-ai': ['Peak XV Partners'],
  'shield-ai': ['Breyer Capital', 'Silicon Valley Bank'], 'stability-ai': ['Greycroft'], stepfun: ['Shanghai State-owned Capital Investment'], 'tempus-ai': ['Novo Holdings', 'Franklin Templeton Investments', 'Revolution LLC'], 'thinking-machines-lab': [JS], 'unitree-robotics': ['Matrix Partners', 'Shunwei Capital'],
  vultr: ['LuminArx Capital Management'], waabi: ['G2 Venture Partners'], wayve: ['Eclipse Ventures'], 'x-square-robot': ['Shenzhen Capital Group'],
}
// "Other AI" was where a company landed when nothing else was known about it.
const KIND = {
  'Chips & hardware': ['astera-labs'], 'Robotics & vehicles': ['berkshire-grey', 'furhat-robotics', 'physical-intelligence', 'waabi', 'x-square-robot'], 'Model labs': ['modelbest', 'sarvam-ai'],
  Applications: ['cluely', 'decagon', 'emergent-labs', 'eudia', 'hirevue', 'legora', 'lightricks', 'picsart'], 'Cloud & data': ['braintrust', 'livekit', 'llamaindex', 'prime-intellect'],
}
const CAVEAT = { 'jane-street-capital>coreweave': 'Bought existing shares, not a funding round', 'named-macquarie-capital>coreweave': 'Bought existing shares, not a funding round', 'coreweave>eleutherai': 'Computing power, not money', 'founders-fund>palantir': 'The source mentions it only in passing' }
const RELATED = { google: 'CapitalG and GV', capitalg: 'Google and GV', gv: 'Google and CapitalG', openai: 'the OpenAI Startup Fund', 'openai-startup-fund': 'OpenAI', 'jeff-bezos': 'Bezos Expeditions', 'bezos-expeditions': 'Jeff Bezos', intel: 'Intel Capital', 'intel-capital': 'Intel', salesforce: 'Salesforce Ventures', 'salesforce-ventures': 'Salesforce' }

const host = (u) => new URL(u).hostname.replace(/^www\./, ''), STANDING = { commitment: 'Promised when reported', 'term sheet': 'Term sheet, not yet closed', proposed: 'Proposed, not yet closed' }
const day = (d) => (/^\d{4}-\d\d-\d\d$/.test(d ?? '') ? new Date(`${d}T00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }) : d)
function sourceOf(r) {
  const list = [...(r.quote ? [{ publisher: `Wikipedia, “${r.page}”`, url: r.pageUrl }] : []), ...r.cited, ...(r.support ?? [])]
  return list.slice(0, 3).map((c) => ({ name: c.publisher || host(c.url), url: c.archive ?? c.url, date: day(c.date) }))
}
export function chartData(atlas, evidence) {
  const kinds = new Map(Object.entries(KIND).flatMap(([g, ids]) => ids.map((id) => [id, g]))), all = new Map(atlas.companies.map((c) => [c.id, { id: c.id, name: c.name.replace(/ \(.*/, ''), full: c.name, g: kinds.get(c.id) ?? c.group, country: c.country, founded: c.founded, about: c.description, by: new Map(), backs: new Map() }]))
  const join = (a, b, records) => { const tie = { a, b, records, caveat: CAVEAT[`${a.id}>${b.id}`] ?? (records.every((r) => r.standing) ? STANDING[records[0].standing] : records.every((r) => r.reported) ? 'Reported by the press, not confirmed' : null) }; a.backs.set(b, tie); b.by.set(a, tie) }
  for (const l of atlas.links) if (l.type === 'investment') join(all.get(l.from), all.get(l.to), l.evidence.map((i) => evidence[i]))
  const before = [...all.values()].reduce((n, c) => n + c.backs.size, 0)
  for (const [id, list] of Object.entries(NAMED)) for (const item of list) {
    const [key, words, renamed] = Array.isArray(item) ? item : [item, item], known = Array.isArray(item) && !renamed, to = all.get(id), at = known ? key : `named-${key.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
    const said = new RegExp(`(^|[^A-Za-z0-9])${words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^A-Za-z0-9])`), records = [...new Map(evidence.filter((r) => r.type === 'investment' && r.to === id && r.quote && said.test(r.quote)).map((r) => [r.quote, r])).values()].map(({ contribution, detail, latest, standing, ...r }) => r)
    // The site's own data has had these since December 28, so there is nothing to add.
    if (to && [...to.by.keys()].some((c) => c.id === at || c.name === key)) continue
    if (!to || !records.length || (known && !all.has(at))) throw new Error(`No quotation names ${words} as an investor in ${id}`)
    if (!all.has(at)) all.set(at, { id: at, name: key, full: key, g: 'Investors', by: new Map(), backs: new Map() })
    join(all.get(at), to, records)
  }
  const investors = [...all.values()].filter((c) => c.backs.size).sort((a, b) => b.backs.size - a.backs.size || a.name.localeCompare(b.name)), companies = [...all.values()].filter((c) => c.by.size).sort((a, b) => b.by.size - a.by.size || a.name.localeCompare(b.name)), ties = investors.reduce((n, c) => n + c.backs.size, 0)
  return { investors, companies, ties, added: ties - before, related: RELATED, sourceOf, collected: atlas.stats.collected }
}
