<script>
  import { buildAtlas } from './lib/atlas.js'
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
  let { loading } = $props()
  let atlas = $state.raw(null), evidence = $state.raw(null), failed = $state(false)
  const fail = (error) => { console.error(error); failed = true }
  // svelte-ignore state_referenced_locally
  { loading.data.then((data) => (atlas = buildAtlas(data))).catch(fail); loading.evidence.then((list) => (evidence = list)).catch(fail) }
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
  $effect(() => { if (old && !Start) import('./Start.svelte').then((file) => (Start = file.default)).catch(fail) })
  const unknown = $derived(!!atlas && ((!!pair && !!lost) || (route[0] === 'company' && !company) || (route[0] === 'sea' && !!route[1] && !company && route[1] !== 'most' && !route[1].startsWith('who-'))))
  const page = $derived(old ? (Start ? 'old' : 'wait') : !atlas || (!evidence && ['company', 'sea'].includes(route[0])) ? 'wait' : unknown ? 'missing' : route[0] === 'company' && company ? 'company' : ['about', 'sea', 'compare'].includes(route[0]) ? route[0] : 'home')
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
  function skip(e) { e.preventDefault(); heading()?.focus() }
</script>

<svelte:head><title>{title}</title></svelte:head>
<svelte:window onhashchange={moved} />

<a class="skip-to-main" href={hash || '#/'} onclick={skip}>Skip to main content</a>
<Header bind:this={header} {atlas} {page} onpick={open} />
{#if page === 'wait'}<p class="loading" role="status">{failed ? 'The company data could not be loaded. Check your connection and reload the page.' : 'Loading the company data…'}</p>
{:else if page === 'home'}<HomePage {atlas} query={address.query} />
{:else if page === 'old'}<Start {atlas} {evidence} {failed} {route} />
{:else if page === 'company'}{#key company.id}<Company {atlas} {company} {evidence} chosen={route[2]} part={route[3]} />{/key}
{:else if map}<Explore {atlas} {evidence} id={route[1]} to={route[2]} query={address.query} onsearch={() => header.find()} />
{:else if page === 'sea'}<Sea {atlas} id={route[1]} />
{:else if page === 'compare'}<Compare {atlas} {evidence} {failed} left={pair[0]} right={pair[1]} investor={address.query.investor} view={address.query.group} records={[address.query.leftRecord, address.query.rightRecord]} />
{:else if page === 'missing'}<main class="page"><h1>We don't have that one</h1><p class="intro">No company or investor here has the address “{lost}”. Search for it above, or <a href="#/sea">explore the map</a>.</p></main>
{:else}<About stats={atlas.stats} />{/if}
