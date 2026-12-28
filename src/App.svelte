<script>
  import { tick } from 'svelte'
  import { buildAtlas } from './lib/atlas.js'
  import { readEvidence } from './lib/evidence.ts'
  import About from './About.svelte'
  import Company from './Company.svelte'
  import Explore from './Explore.svelte'
  import Header from './Header.svelte'
  import StarHome from './stars/Home.svelte'
  import StarCompare from './stars/Compare.svelte'
  import Connect from './stars/Connect.svelte'
  import Play from './stars/Play.svelte'
  import Stage from './stars/Stage.svelte'
  import Nav from './stars/Nav.svelte'
  import Time from './stars/Time.svelte'
  import { letters } from './stars/draw.svelte.js'
  import { flows } from './stars/view.svelte.js'
  import { SITE, titled } from './lib/brand.ts'
  import { FILTERS, parseHash } from './lib/explore.js'
  import { forward } from './lib/moved.ts'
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
  const loads = $state({ atlas: 'loading', evidence: 'loading' })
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
    const [first, second] = [loads.atlas === 'failed' || misfit, loads.evidence === 'failed']
    if (first) { loads.atlas = 'retrying'; companies = load('atlas', 'reload') }
    if (second) loads.evidence = 'retrying'
    await Promise.all([companies, second && load('evidence', 'reload')])
  }
  async function relight() { arriving = true; await retry() }
  async function reopen() { if (stuck !== 'failed') return; arriving = true; await retry(); tried = true }
  let hash = $state(location.hash)
  // Addresses of pages that have since been folded into the company page or Explore.
  const MOVED = { octopus: 'company', network: 'sea', path: 'sea', money: 'sea', ask: 'sea', stats: 'sea', arms: 'sea', category: 'sea' }
  // Addresses of pages that are gone lead on at once, and the address bar follows, so what is copied from it is the new one.
  const onward = $derived(forward(hash, atlas))
  $effect(() => { if (onward) { history.replaceState(null, '', onward); hash = onward } })
  const address = $derived(parseHash(onward ?? hash))
  const route = $derived.by(() => { const [first, ...rest] = address.parts, now = MOVED[first]; return now ? [now, ...(['octopus', 'network', 'path'].includes(first) ? rest : [])] : [first, ...rest] })
  // #/compare on its own opens the pair with the most to see, #/connect one with a few steps between them.
  const pair = $derived(route[0] === 'compare' ? [route[1] || 'openai', route[2] || (route[1] === 'anthropic' ? 'openai' : 'anthropic')] : route[0] === 'connect' ? [route[1] || 'tesla', route[2] || 'mistral-ai'] : null)
  const lost = $derived(pair ? pair.find((id) => atlas && !atlas.byId.has(id)) : route[1])
  const company = $derived(atlas?.byId.get(route[1]) ?? null)
  const unknown = $derived(!!atlas && ((!!pair && !!lost) || (route[0] === 'company' && !company) || (route[0] === 'sea' && !!route[1] && !company)))
  const page = $derived(!atlas ? 'wait' : unknown ? 'missing' : route[0] === 'company' && company ? 'company' : ['about', 'sea', 'compare', 'connect', 'time', 'play'].includes(route[0]) ? route[0] : 'home')
  // The star pages draw the evidence itself, in letters whose widths they measure, so they wait for both.
  const STARS = ['home', 'compare', 'connect', 'time', 'play'], starry = $derived(STARS.includes(page))
  let lettered = $state(false)
  $effect(() => { if (starry) letters().then(() => (lettered = true)) })
  // Without the companies there is no page to show, only this.
  const stuck = $derived(['failed', 'retrying'].find((s) => s === loads.atlas))
  // The map shows no evidence until a tie is chosen, so there the names are drawn first.
  // svelte-ignore state_referenced_locally
  { (route[0] === 'sea' && !route[2] && address.query.view !== 'list' ? companies.then(() => tick()) : Promise.resolve()).then(() => load('evidence')) }
  // Searching from the map stays on the map. From anywhere else it opens a profile.
  const open = (id) => (location.hash = `#/${page === 'sea' ? 'sea' : 'company'}/${id}`)
  let header = $state()
  const title = $derived(page === 'company' ? titled(company.name) : page === 'home' || !route[0] ? `${SITE}: who is behind the AI companies?` : page === 'wait' ? SITE : page === 'about' ? titled('About') : page === 'connect' ? titled('Connect') : page === 'time' ? titled('Time machine') : page === 'play' ? titled('Play') : page === 'compare' ? titled(`Who invested in both ${pair.map((id) => shortName(atlas.byId.get(id))).join(' and ')}?`) : page === 'missing' ? titled('Not found') : titled((FILTERS.find((f) => f.id === address.query.filter) ?? FILTERS[0]).ask(company ? shortName(company) : 'OpenAI')))
  // Choosing something on a page keeps your place and your focus. A new page or company starts at the top, with the focus on its
  // heading, so a keyboard goes on from there and a screen reader says where you are.
  const place = $derived(`${page === 'wait' ? `wait ${route[0]}` : page} ${pair ? '' : company?.id}`)
  let arriving = false
  function moved() { const was = place; hash = location.hash; if (place !== was) arriving = true }
  $effect(() => {
    void place; void evidence; void lettered; void loads.evidence
    if (!arriving || page === 'wait' || (starry && !(evidence && lettered) && loads.evidence !== 'failed')) return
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
      if (at.closest('.picked, .strip')) { if (scrollY !== y) scrollTo(0, y); return }
      const r = at.getBoundingClientRect(), bar = document.querySelector('main .jumps, main .ledger > .head'), below = bar && bar.compareDocumentPosition(at) & Node.DOCUMENT_POSITION_FOLLOWING && !bar.contains(at)
      const top = (below ? bar : document.querySelector('header'))?.getBoundingClientRect().bottom ?? 0, foot = document.querySelector('.compact .picked, .strip')?.getBoundingClientRect().top ?? innerHeight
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
{#if !starry || flows()}<Header bind:this={header} {atlas} {page} onpick={open} />{/if}
{#if page === 'wait' && stuck}<main class="page"><div role="alert"><h1>{tried ? 'The data still didn’t load' : 'The data didn’t load'}</h1><p class="intro">This page needs the list of companies and investors. Check your connection, then try again.</p></div><button class="solid" aria-disabled={stuck === 'retrying'} onclick={reopen}>{stuck === 'retrying' ? 'Trying again…' : 'Try again'}</button></main>
{:else if page === 'wait'}<p class="loading" role="status">Loading the company data…</p>
{:else if starry && !(evidence && lettered)}<Stage page={page}>{#if !flows()}<Nav {page} />{/if}<div class="k-wait">{#if ['failed', 'retrying'].includes(loads.evidence)}<div role="alert"><h1>The sources didn’t load.</h1><p>This page draws every tie from its source. Check your connection, then try again.</p></div><button class="k-pill k-main" aria-disabled={loads.evidence === 'retrying'} onclick={relight}>{loads.evidence === 'retrying' ? 'Trying again…' : 'Try again'}</button>{:else}<p role="status">Lighting the stars…</p>{/if}</div></Stage>
{:else if page === 'home'}<StarHome {atlas} {evidence} query={address.query} />
{:else if page === 'connect'}<Connect {atlas} {evidence} from={pair[0]} to={pair[1]} query={address.query} />
{:else if page === 'time'}<Time {atlas} {evidence} year={route[1]} />
{:else if page === 'play'}<Play {atlas} {evidence} />
{:else if page === 'company'}{#key company.id}<Company {atlas} {company} {evidence} evidenceState={loads.evidence} onretry={retry} chosen={route[2]} part={route[3]} query={address.query} />{/key}
{:else if page === 'sea'}<Explore {atlas} {evidence} evidenceState={loads.evidence} onretry={retry} id={route[1]} to={route[2]} query={address.query} onsearch={() => header.find()} />
{:else if page === 'compare'}<StarCompare {atlas} {evidence} left={pair[0]} right={pair[1]} query={address.query} />
{:else if page === 'missing'}<main class="page"><h1>We don't have that one</h1><p class="intro">No company or investor here has the address “{lost}”. Search for it above, or <a href="#/">go back to the star chart</a>.</p></main>
{:else}<About stats={atlas.stats} />{/if}
