<script>
  // Explore: one company in the middle, and the companies it is tied to around it, as a map or as a list, beside the evidence for one of them.
  // Everything a visitor can choose is in the address: see exploreHash in lib/explore.js.
  import { tick, untrack } from 'svelte'
  import { kindOf, tieOf } from './lib/atlas.js'
  import { FILTERS, NO_RECORD, START, alsoWork, claimOf, countsOf, exploreHash, firstOf, openingRecord, pairsOf, partOf, readLink, recordKey } from './lib/explore.js'
  import { KINDS } from './lib/creatures.js'
  import { lineOf, oneWay } from './lib/ties.ts'
  import { shortName } from './lib/world.js'
  import EvidenceWait from './EvidenceWait.svelte'
  import ExploreCounts from './ExploreCounts.svelte'
  import ExploreMap from './ExploreMap.svelte'
  import Inspector from './Inspector.svelte'
  import TieGlyph from './TieGlyph.svelte'
  import TieKey from './TieKey.svelte'
  let { atlas, evidence, evidenceState, onretry, id = null, to = null, query = {}, onsearch } = $props()

  const focus = $derived(atlas.byId.get(id ?? START)), name = $derived(shortName(focus))
  const filter = $derived(FILTERS.some((f) => f.id === query.filter) ? query.filter : 'all')
  const kind = $derived(FILTERS.find((f) => f.id === filter)), cash = $derived(filter === 'funded' || filter === 'backs')
  const counts = $derived(countsOf(atlas, focus.id)), every = $derived(pairsOf(atlas, focus.id, filter))
  // Investors that also work with the company: the one question that narrows the investor view.
  const both = $derived(filter === 'funded' ? alsoWork(every) : []), also = $derived(query.also === 'works' && both.length > 0)
  const pairs = $derived(also ? both : every)
  // The chosen neighbour, even if the filter would leave it out.
  const pair = $derived(to ? pairsOf(atlas, focus.id).find((p) => p.id === to) ?? null : null)
  const main = $derived(every.find((p) => p.id === to)?.link ?? null)
  // The link being read. It is a preview when it belongs to another view: the map keeps its own line.
  const link = $derived(pair && (pair.links.find((l) => l.type === query.type && (!query.from || l.from === query.from)) ?? main ?? pair.link))
  const group = $derived(link && tieOf(link, focus.id)), preview = $derived(!!link && filter !== 'all' && group !== filter)
  const drawn = $derived(preview ? main : link)

  let wide = $state(innerWidth)
  const phone = $derived(wide < 900), view = $derived(query.view === 'list' ? 'list' : 'map')
  // look=1: chosen on the map, with the evidence closed. An address without it opens the evidence, as every address shared before this did.
  const looking = $derived(!!pair && query.look === '1' && !!drawn), reading = $derived(!!pair && !looking)
  // Beside the evidence there is less room for the controls.
  const tight = $derived(phone || (reading && wide < 1160))
  // What is only for this visit: how far each list was opened, names that were added, and whether a phone's strip is folded.
  const FRESH = { more: {}, pins: [] }
  let opened = $state.raw({}), folded = $state(false)
  const spot = $derived(`${focus.id}/${filter}`), kept = $derived(opened[spot] ?? FRESH)
  const missing = $derived([['funded', 'investors'], ['backs', 'investments it made'], ['business', 'business ties'], ['other', 'other ties']].filter(([g]) => !counts[g]).map(([, n]) => n))
  // The last companies that were in the middle. Going back to one of them shortens the trail instead of growing it.
  let trail = $state.raw([])
  $effect(() => { const next = focus.id; untrack(() => { const at = trail.indexOf(next); trail = at < 0 ? [...trail, next].slice(-5) : trail.slice(0, at + 1) }) })
  // Two companies with an address of their own, but nothing on record between them.
  const lost = $derived(to && !pair && counts.all)

  // ---- Moving through it. Each step is one step of the Back button; only the record and the kind of tie replace it.
  const here = () => ({ focus: focus.id, pair: pair?.id, type: query.type, from: query.from, record: query.record, filter, also: also ? 'works' : null, view: query.view, look: query.look })
  function go(change, instead = false) { const next = exploreHash({ ...here(), ...change }); if (next !== location.hash) { if (instead) location.replace(next); else location.hash = next } }
  const pick = (l) => ({ type: l.type, from: l.from, record: evidence ? openingRecord(atlas, evidence, l).key : null })
  // Another view keeps the chosen company if it has a place there, and lets go of it if not.
  function show(id) {
    const p = pairsOf(atlas, focus.id, id).find((p) => p.id === to)
    go({ filter: id, also: null, ...(!pair ? {} : !p ? { pair: null } : id === 'all' || tieOf(link, focus.id) === id ? {} : pick(p.link)) })
  }
  // Opening a preview is a step of its own, so Back returns to the same dated record.
  async function look(l) { const next = arrived(); go(pick(l)); await next; history.replaceState({ ...history.state, looked: true }, ''); settle() }
  function unlook() { if (history.state?.looked) history.back(); else if (main) go(pick(main), true); arrived().then(settle) }
  // Showing it on the map takes the preview's place in the history: Back then returns to where the preview began.
  async function place() { const next = arrived(), instead = !!history.state?.looked; go({ filter: group, also: null }, instead); await next; settle() }
  const settle = () => { if (phone) scrollTo(0, 0); claim() }, claim = () => document.getElementById('claim')?.focus({ preventScroll: true })
  // The browser announces a new address a moment after it is set.
  const arrived = () => new Promise((done) => addEventListener('hashchange', () => tick().then(done), { once: true }))
  // On a phone the evidence covers the map. However it is closed, by the button, Escape or Back, the page returns to where it was.
  let was = null, covered = false
  $effect(() => {
    const now = reading && phone
    if (covered && !now && was !== null) { const y = was; was = null; tick().then(() => { scrollTo(0, y); requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, y))) }) }
    covered = now
  })
  // On a phone's map, choosing a name says a little about it first; the evidence is a second step.
  async function select(l) {
    if (l === link) return looking ? read() : claim()
    const first = phone && view === 'map'
    if (phone && !first) was = scrollY
    folded = false
    const next = arrived(); go({ pair: l.from === focus.id ? l.to : l.from, ...pick(l), look: first ? '1' : null }); await next
    if (!first) settle()
  }
  async function read() { if (phone) was = scrollY; const next = arrived(); go({ look: null }); await next; settle() }
  // On the map, closing the evidence leaves its line lit; a second step lets go of it.
  async function close() {
    const id = to, stay = reading && view === 'map' && drawn, back = was !== null, next = arrived()
    go(stay ? { look: '1', ...(preview ? pick(main) : {}) } : { pair: null }); await next
    ;(document.querySelector(`.explore [data-id="${id}"][aria-pressed="true"]`) ?? document.querySelector(`.explore [data-id="${id}"]`))?.focus({ preventScroll: phone && back })
  }
  function key(e) { if (e.key === 'Escape' && pair && !document.querySelector('dialog[open], :popover-open')) close() }
  const open = (id) => (location.hash = exploreHash({ focus: id }))

  let find = $state(''), order = $state('records')
  $effect(() => { void focus.id; void filter; find = '' })
  const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  // What the table says about each company: the latest confirmed round, or the record chosen for it.
  const table = $derived(view !== 'list' ? [] : pairs.map((p) => {
    const read = cash && evidence ? readLink(atlas, evidence, p.link) : [], mine = cash && p.id === to && !preview ? read.find((x) => x.key === query.record) : null
    return { ...p, row: mine ?? firstOf(read), chosen: !!mine && mine !== firstOf(read), n: p.links.reduce((s, l) => s + l.evidence.length, 0) }
  }))
  const rows = $derived(table.filter((p) => !plain(find) || [p.company.name, ...p.company.names].some((n) => plain(n).includes(plain(find))))
    .toSorted((a, b) => (order === 'name' ? shortName(a.company).localeCompare(shortName(b.company)) : order === 'date' ? (b.row?.order ?? 0) - (a.row?.order ?? 0) : 0)))
  const kinds = (p) => [...new Set(p.links.filter((l) => l !== p.link && tieOf(l, focus.id) !== filter).map(kindOf))].join(', ')
  const tally = (p) => [...Map.groupBy(p.links, (l) => kindOf(l).toLowerCase())].map(([k, ls]) => many(ls.reduce((s, l) => s + l.evidence.length, 0), `${k} record`, `${k} records`)).join(' · ')
  const many = (n, one, more) => `${n} ${n === 1 ? one : more}`
  const says = (p) => claimOf(atlas, p.link)
</script>

<svelte:window bind:innerWidth={wide} onkeydown={key} />

<main class={['explore', reading && 'open']}>
  <div class="main">
    <div class={['head', phone && reading && 'sr']}>
      <div class="title">
        {#if trail.length > 1 && !(phone && reading)}<nav class="trail" aria-label="Companies you came through">{#each trail as id (id)}{#if id === focus.id}<span aria-current="page">{name}</span>{:else}<a href={exploreHash({ focus: id })}>{shortName(atlas.byId.get(id))}</a><i aria-hidden="true">›</i>{/if}{/each}</nav>{/if}
        <h1>{tight ? kind.short(name) : kind.ask(name)}</h1>
        {#if !(phone && reading)}<a class="profile" href="#/company/{focus.id}">Company profile</a>{/if}
      </div>
      {#if counts.all && !(phone && reading)}
        <div class="controls">
          {#if tight}
            <label class="which"><span class="sr">Which relationships to show</span><select value={filter} onchange={(e) => show(e.currentTarget.value)}>{#each FILTERS as f (f.id)}<option value={f.id} disabled={!counts[f.id]}>{f.id === 'all' ? 'All companies' : f.name} ({counts[f.id]})</option>{/each}</select><svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1l5 5 5-5" /></svg></label>
          {:else}
            <div class="filters" role="group" aria-label="Which relationships to show">{#each FILTERS as f (f.id)}<button aria-pressed={filter === f.id} disabled={!counts[f.id]} onclick={() => show(f.id)}>{f.name}<span>{counts[f.id]}</span></button>{/each}</div>
          {/if}
          <div class="switch" role="group" aria-label="Show as">{#each [['map', 'Map'], ['list', 'List']] as [v, label] (v)}<button aria-pressed={view === v} onclick={() => go({ view: v === 'list' ? 'list' : null })}>{label}</button>{/each}</div>
        </div>
        {#if lost}<p class="lost" role="status">{NO_RECORD} between {name} and {atlas.byId.has(to) ? shortName(atlas.byId.get(to)) : `“${to}”`}. That is a gap in our sources, not proof that there is no tie.</p>{/if}
        {#if filter === 'all'}{#key focus.id}<ExploreCounts {atlas} focus={focus.id} />{/key}
        {:else if pairs.length}<p class="total" role="status"><b>{many(pairs.length, kind.one, kind.more)}</b>{also ? ` that also work with ${name}, as a partner or supplier` : ''}</p>{/if}
        {#if both.length}<p class="question">{#if also}<button onclick={() => go({ also: null, ...(pair && !every.some((p) => p.id === to) ? { pair: null } : {}) })}>Show all investors</button>
          {:else}<button onclick={() => go({ also: 'works', ...(pair && !both.some((p) => p.id === to) ? { pair: null } : {}) })}>Which investors also work with {name}? <b>{both.length}</b></button>{/if}</p>{/if}
      {/if}
    </div>

    {#if !counts.all}
      <div class="empty"><p>We have no recorded connections for {name}. The sentence may not exist in our sources, or our program may have missed it.</p><p><a class="solid" href="#/company/{focus.id}">Open its profile</a> <button class="solid" onclick={onsearch}>Search for another</button></p></div>
    {:else if phone && reading}
      {@const [a, b] = [link.from, link.to].map((x) => atlas.byId.get(x))}
      <div class="duo"><b class={[a.id === pair.id && 'on']}>{shortName(a)}</b><TieGlyph kind={lineOf(link)} arrow={oneWay(link)} wide={wide < 375 ? 32 : 48} lit /><b class={[b.id === pair.id && 'on']}>{shortName(b)}</b>
        <button class="shut" aria-label="Close this relationship" onclick={close}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg></button></div>
    {:else if !pairs.length}
      <div class="empty"><p>{filter === 'funded' ? `We have no recorded investors in ${name}.` : filter === 'backs' ? `We have no recorded investments by ${name}.` : `We have no recorded ties of this kind for ${name}.`} That is a gap in our sources, not proof that there are none.</p><p><button class="solid" onclick={() => show('all')}>Show all of its connections</button></p></div>
    {:else if view === 'map'}
      {#key spot + also}<ExploreMap {atlas} {evidence} focus={focus.id} {name} {filter} {phone} only={also ? both : null} link={drawn} {looking} record={query.record} more={kept.more} pins={kept.pins} bind:folded
        onmore={(g, times, pins) => (opened = { ...opened, [spot]: { more: { ...kept.more, [g]: times }, pins } })} onselect={select} onlist={(g) => go({ filter: g, also: also ? 'works' : null, view: 'list' })} onopen={open} onread={read} onclear={close} onall={() => show('all')} />{/key}
      {#if filter === 'all' && missing.length}<p class="absent">No {new Intl.ListFormat('en', { type: 'disjunction' }).format(missing)} on record for {name}. That is a gap in our sources, not proof that there are none.</p>{/if}
      <TieKey links={pairs.flatMap((p) => p.links.filter((l) => filter === 'all' || tieOf(l, focus.id) === filter))} />
    {:else}
      <div class="list">
        <div class="tools"><input type="search" aria-label="Find in this list" placeholder={filter === 'funded' ? 'Find an investor' : 'Find a company'} bind:value={find} />
          <label>Sort by <select bind:value={order}><option value="records">Most records</option><option value="name">Name</option>{#if cash}<option value="date">Latest date</option>{/if}</select></label></div>
        {#if cash && !evidence && !pair}<EvidenceWait {evidenceState} home=".tools input" {onretry} />{/if}
        {#if cash && evidenceState !== 'loading'}
          <div class="table" role="table" aria-label={kind.ask(name)}>
            <div class="tr th" role="row"><span role="columnheader">{filter === 'funded' ? 'Investor' : 'Company'}</span><span role="columnheader">Latest recorded round</span><span role="columnheader">{filter === 'funded' ? 'Investor’s contribution' : `${name}’s contribution`}</span><span role="columnheader">Other ties</span><span role="columnheader">Evidence</span></div>
            {#each rows as p (p.id)}
              <div class={['tr', p.id === to && 'hot']} role="row"><span class="who" role="cell"><button data-id={p.id} aria-pressed={p.id === to} aria-label="{says(p)}. Show the evidence." onclick={() => select(p.link)}><b>{shortName(p.company)}</b><small>{KINDS[p.company.group].label}</small></button></span>
                {#if p.row}<span class="round" role="cell"><b>{p.row.brief ?? 'No date recorded'}</b><small>{p.row.what}{p.chosen ? ' · the one you chose' : ''}{p.row.e.reported ? ' · press report' : ''}{p.row.brief && !p.row.dated ? ' · date of the report' : ''}</small></span>
                <span class="sum" role="cell"><i class="only">Contribution</i> {partOf(p.row)}</span>{:else}<span class="round unread" role="cell">Round not loaded</span><span class="sum unread" role="cell">Amount not loaded</span>{/if}<span class="ties" role="cell">{#if kinds(p)}<i class="only">Also:</i> {kinds(p)}{:else}<i class="none-yet">None recorded</i>{/if}</span><span class="see" role="cell">{tally(p)}</span></div>
            {:else}<p class="nothing">No {kind.one} matches “{find}”.</p>{/each}
          </div>
        {:else if !cash}
          <ul>{#each rows as p (p.id)}
            <li><button class={[p.id === to && 'hot']} data-id={p.id} aria-pressed={p.id === to} onclick={() => select(p.link)}><span><b>{shortName(p.company)}</b><small>{KINDS[p.company.group].label}</small></span><span class="claim">{says(p)}{#if p.links.length > 1}<small>Also: {[...new Set(p.links.slice(1).map(kindOf))].join(', ')}</small>{/if}</span><span class="see">{many(p.n, 'record', 'records')}</span></button></li>
          {:else}<li class="nothing">No connection of {name} matches “{find}”.</li>{/each}</ul>
        {/if}
      </div>
    {/if}

  </div>
  {#if reading}
    <Inspector {atlas} {evidence} {evidenceState} {onretry} {focus} {pair} {link} {group} {preview} back={main} {phone} mapped={view === 'map' && !phone} record={query.record} onclose={close} onlook={look} onunlook={unlook} onplace={place} onrecord={(e) => go({ type: link.type, from: link.from, record: recordKey(e) }, true)} onexplore={() => open(pair.id)} />
  {/if}
</main>

<style>
  .explore { display: grid; grid-template-columns: minmax(0, 1fr); min-height: calc(100dvh - var(--bar)); }
  .explore.open { grid-template-columns: minmax(0, 1fr) clamp(350px, 28.5vw, 420px); }
  .explore.open > :global(.inspector) { position: sticky; top: var(--bar); height: calc(100dvh - var(--bar)); border-left: 1px solid var(--ink); }
  .main { position: relative; display: flex; flex-direction: column; min-width: 0; padding: 0 40px; }
  .head { padding-top: 22px; }
  .title { display: grid; grid-template-columns: 1fr auto; align-items: baseline; gap: 0 24px; }
  h1 { font: 420 clamp(28px, 2.7vw, 38px)/1.15 Newsreader, 'Newsreader Backup', Georgia, serif; letter-spacing: -0.015em; }
  .trail { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 0 10px; font-size: 15px; color: var(--muted); }
  .trail a { color: var(--red); font-weight: 600; text-decoration: none; }
  .trail a:hover { text-decoration: underline; }
  .profile { font-weight: 600; font-size: 15px; color: var(--red); text-decoration: none; white-space: nowrap; }
  .profile:hover { text-decoration: underline; }
  .total { padding-top: 9px; font-size: 15px; line-height: 22px; color: var(--muted); }
  .total b { font-weight: 600; color: var(--ink); }
  .question { display: flex; flex-wrap: wrap; align-items: center; gap: 0 14px; font-size: 15px; }
  .question button { min-height: 40px; padding: 0; border: 0; background: none; color: var(--red); font-weight: 600; text-align: left; }
  .question button:hover { text-decoration: underline; }
  .question button b { margin-left: 4px; }
  .controls { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-top: 6px; border-bottom: 1px solid var(--rule); }
  .filters { display: flex; gap: clamp(14px, 2.4vw, 38px); }
  .filters button { min-height: 48px; margin-bottom: -1px; padding: 0; border: 0; border-bottom: 3px solid transparent; background: none; color: var(--muted); font-weight: 600; white-space: nowrap; }
  .filters button span { margin-left: 9px; font-weight: 500; }
  .filters button:hover:not(:disabled) { color: var(--ink); }
  .filters button[aria-pressed='true'] { border-color: var(--ink); color: var(--ink); }
  button:disabled { opacity: 0.45; cursor: default; }
  .which { position: relative; flex: 1; min-width: 0; max-width: 340px; }
  .which select { width: 100%; height: 44px; padding: 0 32px 0 12px; border: 1px solid var(--muted); border-radius: 0; background: none; font-size: 16px; font-weight: 600; appearance: none; }
  .which svg { position: absolute; right: 12px; top: 18px; width: 12px; fill: none; stroke: currentColor; stroke-width: 1.8; pointer-events: none; }
  .switch { display: flex; flex: none; border: 1px solid var(--muted); }
  .switch button { min-width: 68px; min-height: 38px; border: 0; background: none; font-size: 15px; font-weight: 600; }
  .switch button[aria-pressed='true'] { background: var(--ink); color: var(--sheet); }

  .list { padding: 14px 0 32px; }
  .tools { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 20px; }
  .list input, .tools select { height: 44px; padding: 0 14px; border: 1px solid var(--muted); border-radius: 0; background: var(--sheet); font-size: 16px; }
  .list input { width: min(340px, 100%); }
  .tools label { display: flex; align-items: center; gap: 10px; font-size: 15px; color: var(--muted); }
  .tools select { color: var(--ink); }
  .table { margin-top: 10px; }
  .tr { position: relative; display: grid; grid-template-columns: minmax(170px, 1.3fr) minmax(130px, 1fr) minmax(120px, 0.9fr) minmax(110px, 1fr) minmax(130px, 1fr); align-items: center; gap: 16px; min-height: 62px; padding: 6px 10px 6px 0; border-bottom: 1px solid var(--rule); line-height: 1.3; }
  .th { min-height: 44px; border-color: var(--ink); font-size: 14px; font-weight: 600; color: var(--muted); }
  .who { min-width: 0; }
  .who button { min-width: 0; padding: 0; border: 0; background: none; text-align: left; line-height: 1.3; }
  /* The whole row opens the evidence. */
  .who button::after { content: ''; position: absolute; inset: 0; }
  .who button:focus-visible { outline: none; }
  .who button:focus-visible::after { outline: 2px solid var(--ink); outline-offset: -2px; }
  .tr:not(.th):hover { background: var(--sheet); }
  .tr.hot { background: var(--sheet); box-shadow: inset 4px 0 var(--red); }
  .sum { font-weight: 700; }
  .round b { font-size: 16px; }
  .ties, .tr .see { font-size: 15px; white-space: normal; }
  i { font-style: normal; }
  .none-yet { color: var(--muted); }
  .unread { font-weight: 400; color: var(--muted); }
  .only { display: none; }
  .list ul { margin-top: 10px; }
  .list li { border-bottom: 1px solid var(--rule); }
  .list li button { display: grid; grid-template-columns: minmax(150px, 1fr) minmax(0, 1.8fr) auto; align-items: center; gap: 16px; width: 100%; min-height: 60px; padding: 6px 10px 6px 0; border: 0; background: none; text-align: left; line-height: 1.3; }
  .list li button:hover { background: var(--sheet); }
  .list li button.hot { background: var(--sheet); box-shadow: inset 4px 0 var(--red); }
  .list b { display: block; font-size: 17px; }
  .list li b, .who b { font: 480 20px/1.2 Newsreader, 'Newsreader Backup', Georgia, serif; }
  .list small { display: block; font-size: 14px; color: var(--muted); }
  .see { font-size: 14px; font-weight: 600; color: var(--red); white-space: nowrap; }
  .nothing, .empty { padding: 24px 0; }
  .empty { max-width: 56ch; font-size: 19px; }
  .empty p + p { margin-top: 20px; }
  .empty .solid { border: 0; min-height: 44px; padding: 10px 18px; font-size: 16px; }
  .lost { margin-top: 12px; padding: 10px 14px; border-left: 3px solid var(--ink); background: var(--sheet); font-size: 15px; }
  .absent { padding: 10px 0; font-size: 14px; color: var(--muted); }

  @media (max-width: 899px) {
    .explore, .explore.open { display: block; min-height: 0; }
    .main { min-height: calc(100dvh - var(--bar)); padding: 0 20px; }
    .open .main { display: contents; }
    .explore.open > :global(.inspector) { position: static; height: auto; border-left: 0; }
    .head { padding-top: 12px; }
    .title { display: flex; flex-wrap: wrap; justify-content: space-between; }
    h1 { padding-top: 6px; font-size: 26px; }
    .profile, .trail { line-height: 44px; }
    .trail { width: 100%; }
    .question button { min-height: 44px; }
    .controls { gap: 14px; padding: 4px 0 10px; }
    .switch button { min-width: 52px; min-height: 44px; }
    .list li button { grid-template-columns: minmax(0, 1fr) auto; gap: 2px 12px; }
    .list .claim { grid-column: 1 / -1; grid-row: 2; font-size: 15px; color: var(--muted); }
    /* The two names stay on top. Their evidence scrolls with the page. */
    .duo { position: sticky; z-index: 2; top: var(--bar); display: flex; align-items: center; gap: 12px; padding: 4px 8px 4px 20px; border-bottom: 1px solid var(--ink); background: var(--paper); }
    .duo b { min-width: 0; font: 480 19px/1.15 Newsreader, 'Newsreader Backup', Georgia, serif; overflow-wrap: anywhere; }
    .duo .on { color: var(--red); }
    .shut { display: grid; place-items: center; flex: none; width: 44px; height: 48px; margin-left: auto; padding: 0; border: 0; background: none; }
    .shut svg { width: 19px; fill: none; stroke: currentColor; stroke-width: 2; }
    .tr { grid-template-columns: minmax(0, 1fr); gap: 2px; padding: 10px 6px 10px 0; }
    .th { display: none; }
    .round, .sum, .ties, .tr .see { font-size: 15px; }
    .round b { display: inline; font-size: 15px; }
    .round small { display: inline; margin-left: 8px; }
    .only { display: inline; font-weight: 400; color: var(--muted); }
    .ties:has(.none-yet) { display: none; }
  }
  @media (max-width: 374px) { .which select { padding: 0 22px 0 8px; font-size: 14px; } .which svg { right: 8px; } .controls { gap: 10px; } .duo { gap: 8px; padding-left: 14px; } .duo b { font-size: 17px; } }
</style>
