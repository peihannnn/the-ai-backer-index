<script>
  import { tick } from 'svelte'
  import { buildAtlas } from './lib/atlas.js'
  import { readEvidence } from './lib/evidence.ts'
  import About from './About.svelte'
  import Company from './Company.svelte'
  import Compare from './Compare.svelte'
  import Explore from './Explore.svelte'
  import Sea from './Sea.svelte'
  import Header from './Header.svelte'
  import HomePage from './HomePage.svelte'
  import { LABELS, PICKS } from './lib/journey.js'
  import { SITE, titled } from './lib/brand.ts'
  import { FILTERS, parseHash } from './lib/explore.js'
  import { shortName } from './lib/world.js'
  let atlas = $state.raw(null), evidence = $state.raw(null), tried = $state(false)
  // The page draws at once. The companies, then their evidence, arrive behind it. Each can fail and be asked for again on its own.
  // The evidence is read only against the companies it came with. If they don't fit, either file may be the old one.
  let companies = null, sent = '', misfit = false
  const FILES = {
    // The same companies again are left alone, so that nothing on the page starts over.
    atlas: (text) => { if (text !== sent) { atlas = buildAtlas(JSON.parse(text)); sent = text } },
    evidence: async (text) => { await companies; misfit = true; evidence = readEvidence(atlas, text); misfit = false },
  }
  const loads = $state({ atlas: 'loading', evidence: 'loading', start: 'loading' })
  const fail = (name) => (error) => { console.error(error); loads[name] = 'failed' }
  // A second try goes past the browser's cache, in case what is stored there is the broken part.
  async function load(name, cache = 'default', asked = null) {
    try {
      const r = await (asked ?? fetch(`./data/${name}.json`, { cache })); if (!r.ok) throw new Error(`${name}.json: ${r.status}`)
      await FILES[name](await r.text()); loads[name] = 'ready'
    } catch (error) { fail(name)(error) }
  }
  // index.html has already asked for the companies.
  companies = load('atlas', 'default', window.companies)
  async function retry() {
    // A browser may remember that a page's own code failed to load, so that needs a fresh start.
    if (loads.start === 'failed') return location.reload()
    const [first, second] = [loads.atlas === 'failed' || misfit, loads.evidence === 'failed']
    if (first) { loads.atlas = 'retrying'; companies = load('atlas', 'reload') }
    if (second) loads.evidence = 'retrying'
    await Promise.all([companies, second && load('evidence', 'reload')])
  }
  async function reopen() { if (stuck !== 'failed') return; arriving = true; await retry(); tried = true }
  let hash = $state(location.hash)
  // Addresses of pages that have since been folded into the company page or Explore.
  const MOVED = { octopus: 'company', network: 'sea', path: 'sea', money: 'sea', ask: 'sea', stats: 'sea', arms: 'sea', category: 'sea', connect: 'sea' }
  const address = $derived(parseHash(hash))
  const route = $derived.by(() => { const [first, ...rest] = address.parts, now = MOVED[first]; return now ? [now, ...(['octopus', 'network', 'path'].includes(first) ? rest : [])] : [first, ...rest] })
  // #/compare on its own opens the pair with the most to see.
  const pair = $derived(route[0] === 'compare' ? [route[1] || 'openai', route[2] || (route[1] === 'anthropic' ? 'openai' : 'anthropic')] : null)
  const lost = $derived(pair ? pair.find((id) => atlas && !atlas.byId.has(id)) : route[1])
  const company = $derived(atlas?.byId.get(route[1]) ?? null)
  // The first homepage. Links to its companies and investors still open it, and only they download it.
  const old = $derived(['who', 'backs'].includes(route[0]))
  let Start = $state.raw(null)
  $effect(() => { if (old && !Start) import('./Start.svelte').then((file) => (Start = file.default)).catch(fail('start')) })
  const unknown = $derived(!!atlas && ((!!pair && !!lost) || (route[0] === 'company' && !company) || (route[0] === 'sea' && !!route[1] && !company && route[1] !== 'most' && !route[1].startsWith('who-'))))
  const page = $derived(old ? (Start ? 'old' : 'wait') : !atlas ? 'wait' : unknown ? 'missing' : route[0] === 'company' && company ? 'company' : ['about', 'sea', 'compare'].includes(route[0]) ? route[0] : 'home')
  // Without the companies there is no page to show, only this.
  const stuck = $derived([loads.atlas, old && loads.start].find((s) => s === 'failed' || s === 'retrying'))
  // The map shows no evidence until a tie is chosen, so there the pictures go first. Any step the visitor takes asks for it at once.
  async function calm() {
    await companies; await tick()
    await Promise.race([Promise.all([...document.images].map((i) => i.decode().catch(() => {}))), new Promise((moved) => addEventListener('hashchange', moved, { once: true }))])
  }
  // svelte-ignore state_referenced_locally
  { (route[0] === 'sea' && !route[2] && address.query.view !== 'list' ? calm() : Promise.resolve()).then(() => load('evidence')) }
  // The quiz and the categories have their own page. Everything else under #/sea is the map.
  const map = $derived(page === 'sea' && route[1] !== 'most' && !route[1]?.startsWith('who-'))
  // Searching from a profile opens a profile. From anywhere else it opens the map.
  const open = (id) => (location.hash = `#/${page === 'company' ? 'company' : 'sea'}/${id}`)
  let header = $state()
  const title = $derived(page === 'company' ? titled(company.name) : page === 'old' ? titled(PICKS.includes(route[1]) ? `Who is behind ${LABELS[PICKS.indexOf(route[1])]}?` : 'Who is behind AI?') : page === 'home' || !route[0] ? `${SITE}: who is behind the AI companies?` : page === 'wait' ? SITE : page === 'about' ? titled('About') : page === 'compare' ? titled(`Who invested in both ${pair.map((id) => shortName(atlas.byId.get(id))).join(' and ')}?`) : page === 'missing' ? titled('Not found') : titled(route[1] === 'most' ? 'Who backs the most AI companies?' : map ? (FILTERS.find((f) => f.id === address.query.filter) ?? FILTERS[0]).ask(company ? shortName(company) : 'OpenAI') : 'Browse industries'))
  // Choosing something on a page keeps your place and your focus. A new page or company starts at the top, with the focus on its
  // heading, so a keyboard goes on from there and a screen reader says where you are.
  const place = $derived(`${page === 'wait' ? `wait ${route[0]}` : page} ${map} ${pair ? '' : company?.id}`)
  let arriving = false
  function moved() { const was = place; hash = location.hash; if (place !== was) arriving = true }
  $effect(() => {
    void place
    if (!arriving || page === 'wait') return
    arriving = false
    scrollTo(0, 0)
    // A page that opens on one investor's evidence starts there.
    if (!document.querySelector('main')?.contains(document.activeElement)) (document.getElementById('evidence-title') ?? heading())?.focus({ preventScroll: true })
  })
  function heading() { const h = document.querySelector('main h1') ?? document.querySelector('main'); if (h) h.tabIndex = -1; return h }
  // The address holds the page, so this moves the focus itself instead of following a #link.
  // Safari doesn't give the focus to a button that is clicked, so closing what it opened would leave the focus nowhere.
  function hold(e) { const b = e.target.closest?.('button'); if (b && document.activeElement !== b) b.focus({ preventScroll: true }) }
  // Tab can land on a control that is under the header, or behind the panel on Compare: not every browser scrolls it clear.
  // Inside that panel Safari does the opposite, and scrolls the page until the panel is gone. Checked again after the browser's own scroll.
  let tabbedAt = null
  function uncover({ target: at }) {
    const y = tabbedAt
    tabbedAt = null
    if (y === null || !at.closest('main') || at.closest('.inspector')) return
    const settle = () => {
      if (document.activeElement !== at) return
      if (at.closest('.picked')) { if (scrollY !== y) scrollTo(0, y); return }
      const r = at.getBoundingClientRect(), top = document.querySelector('header').getBoundingClientRect().bottom, foot = document.querySelector('.picked')?.getBoundingClientRect().top ?? innerHeight
      if (r.top < top) scrollBy(0, r.top - top - 8); else if (r.bottom > foot && r.height < foot - top) scrollBy(0, r.bottom - foot + 8)
    }
    settle()
    requestAnimationFrame(() => requestAnimationFrame(settle))
  }
  function skip(e) { e.preventDefault(); heading()?.focus() }
</script>

<svelte:head><title>{title}</title></svelte:head>
<svelte:window onhashchange={moved} onclickcapture={hold} onfocusin={uncover} onkeydowncapture={(e) => (tabbedAt = e.key === 'Tab' ? scrollY : null)} />

<a class="skip-to-main" href={hash || '#/'} onclick={skip}>Skip to main content</a>
<Header bind:this={header} {atlas} {page} onpick={open} />
{#if page === 'wait' && stuck}<main class="page"><div role="alert"><h1>{tried ? 'The data still didn’t load' : 'The data didn’t load'}</h1><p class="intro">This page needs the list of companies and investors. Check your connection, then try again.</p></div><button class="solid" aria-disabled={stuck === 'retrying'} onclick={reopen}>{stuck === 'retrying' ? 'Trying again…' : 'Try again'}</button></main>
{:else if page === 'wait'}<p class="loading" role="status">Loading the company data…</p>
{:else if page === 'home'}<HomePage {atlas} query={address.query} />
{:else if page === 'old'}<Start {atlas} {evidence} failed={loads.evidence === 'failed'} {route} />
{:else if page === 'company'}{#key company.id}<Company {atlas} {company} {evidence} evidenceState={loads.evidence} onretry={retry} chosen={route[2]} part={route[3]} />{/key}
{:else if map}<Explore {atlas} {evidence} evidenceState={loads.evidence} onretry={retry} id={route[1]} to={route[2]} query={address.query} onsearch={() => header.find()} />
{:else if page === 'sea'}<Sea {atlas} id={route[1]} />
{:else if page === 'compare'}<Compare {atlas} {evidence} evidenceState={loads.evidence} onretry={retry} left={pair[0]} right={pair[1]} investor={address.query.investor} view={address.query.group} records={[address.query.leftRecord, address.query.rightRecord]} />
{:else if page === 'missing'}<main class="page"><h1>We don't have that one</h1><p class="intro">No company or investor here has the address “{lost}”. Search for it above, or <a href="#/sea">explore the map</a>.</p></main>
{:else}<About stats={atlas.stats} />{/if}
