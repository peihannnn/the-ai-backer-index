<script>
  // One company, read from top to bottom: who it is, how it was funded, who it is tied to. Evidence opens under what it proves.
  // Everything a visitor can choose is in the address: see companyHash in lib/profile.ts. #/company/nvidia/backs opens one whole list.
  import { onMount, tick, untrack } from 'svelte'
  import { money, tieOf } from './lib/atlas.js'
  import { NO_RECORD, openingRecord } from './lib/explore.js'
  import { KINDS } from './lib/kinds.ts'
  import { companyHash, historyOf, inRound, linkAt, roundAt, sectionsOf } from './lib/profile.ts'
  import { shortName } from './lib/world.js'
  import CompanyProof from './CompanyProof.svelte'
  import EvidenceWait from './EvidenceWait.svelte'
  import FundingHistory from './FundingHistory.svelte'
  import Trend from './Trend.svelte'
  let { atlas, company, evidence, evidenceState, onretry, chosen, part = null, query = {} } = $props()

  let wide = $state(innerWidth)
  const phone = $derived(wide < 900), step = $derived(phone ? 5 : 10), id = $derived(company.id), name = $derived(shortName(company))
  const sections = $derived(sectionsOf(atlas, evidence, id)), count = (g) => sections.find((s) => s.id === g)?.list.length ?? 0
  const past = $derived(evidence ? historyOf(atlas, evidence, id) : null)
  const whole = $derived(!part ? { investors: 'funded', backs: 'backs' }[chosen] ?? null : null)

  // ---- What the address says
  const row = $derived(whole || !chosen ? null : sections.flatMap((s) => s.list).find((n) => n.id === chosen) ?? null)
  const link = $derived(row && linkAt(row, id, part, query, evidence)), group = $derived(link && tieOf(link, id))
  // Until the evidence arrives nobody knows the rounds, so an address that names one is taken at its word.
  const round = $derived(past && roundAt(past.rounds, query.round))
  const under = $derived.by(() => { const r = past && roundAt(past.rounds, query.under); return r && link && [...(r.who ?? r.near), ...r.doubts].some((n) => n.id === row.id && n.link === link) ? r : null })
  const early = $derived(!past && !!row && !!query.under), listed = $derived(!!row && !under && !early)
  // The address can name a company we have no tie to. Say so, rather than quietly showing another.
  const lost = $derived(chosen && !whole && !row ? (atlas.byId.has(chosen) ? shortName(atlas.byId.get(chosen)) : `“${chosen}”`) : null)
  const gone = $derived(!!past && !!query.round && !round)

  // ---- Choosing. Each choice is one step of the Back button; only another record of the same relationship replaces it, as on Explore.
  const here = () => ({ id, pair: row?.id, group, type: link?.type, from: link?.from, record: query.record, under: under?.key ?? (past ? null : query.under), round: round?.key ?? (past ? null : query.round) })
  function go(change, instead = false) { const next = companyHash({ ...here(), ...change }); if (next !== location.hash) { if (instead) location.replace(next); else location.hash = next } }
  const at = (l, record) => ({ type: l.type, from: l.from, group: tieOf(l, id), record: record ?? (evidence ? openingRecord(atlas, evidence, l).key : null) })
  function pick(n, g, r = null) {
    if (n.id === row?.id && g === group && (r?.key ?? null) === (under?.key ?? null)) return close()
    go({ pair: n.id, ...at(n.link, n.record ?? n.hit?.record), under: r?.key ?? null })
  }
  const close = () => go({ pair: null })
  function light(r) { go({ round: r?.key ?? null }) }
  // Its own button goes with the highlight, so the focus returns to the round.
  async function unlight() { const key = round.key; light(null); await arrived(); document.querySelector(`[data-round="${CSS.escape(key)}"] .light`)?.focus({ preventScroll: true }) }
  const arrived = () => new Promise((done) => addEventListener('hashchange', () => tick().then(done), { once: true }))
  function key(e) { if (e.key !== 'Escape' || document.querySelector('dialog[open], :popover-open, [role="listbox"]')) return; if (row) close(); else if (round) unlight() }

  // ---- Where the page and the focus go when evidence opens or closes, by a click, a shared address, Back or Forward
  const spot = $derived(row ? { id: row.id, group, under: query.under ?? null, tie: link.type + link.from } : null), said = $derived(JSON.stringify(spot))
  const opener = (s) => (s.under && document.querySelector(`[data-round="${CSS.escape(s.under)}"] [data-id="${CSS.escape(s.id)}"]`)) || document.querySelector(`#tie-${s.group} [data-id="${CSS.escape(s.id)}"]`)
  function show() { document.querySelector('.tie-proof')?.scrollIntoView({ block: 'nearest' }); document.getElementById('claim')?.focus({ preventScroll: true }) }
  let last = null, landed = null
  $effect(() => {
    void said
    untrack(() => {
      const was = last, first = !mounted; last = spot
      if (first || JSON.stringify(was) === said) return
      if (spot) tick().then(show)
      else tick().then(() => { const b = opener(was); if (!document.querySelector('main').contains(document.activeElement)) { b?.focus({ preventScroll: true }); b?.scrollIntoView({ block: 'nearest' }) } })
    })
  })
  // An address that names evidence, or one whole list, starts there. The history above it is only as tall as it is once the sources have come.
  let mounted = false
  function land() { if (row) { document.querySelector('.tie-proof')?.scrollIntoView({ block: 'start' }); document.getElementById('claim')?.focus({ preventScroll: true }) } else if (whole) document.getElementById(`tie-${whole}`)?.scrollIntoView(); else return; landed = scrollY }
  const next = (f) => requestAnimationFrame(() => requestAnimationFrame(f))
  onMount(() => { mounted = true; next(land) })
  // While the site is still loading, a browser that reloads it puts back the old place, even after the page has gone to the evidence.
  onMount(() => { if (!(row || whole) || document.readyState === 'complete') return; window.history.scrollRestoration = 'manual'; const free = () => (window.history.scrollRestoration = 'auto'); addEventListener('load', free, { once: true }); return () => { removeEventListener('load', free); free() } })
  $effect(() => { if (past) untrack(() => next(() => { if (landed !== null && Math.abs(scrollY - landed) < 4) land(); landed = null })) })
  // svelte-ignore state_referenced_locally
  let more = $state(whole ? { [whole]: 1e3 } : {})
  $effect(() => { if (whole) untrack(() => { more[whole] = 1e3; if (mounted) tick().then(land) }) })
  function jump(e, to) { e.preventDefault(); const el = document.getElementById(to); el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }) }

  // ---- The lists
  const rowsOf = (s) => (s.id === 'funded' ? inRound(s.list, round) : s.list)
  // The chosen company never drops out of a short list.
  const shown = (s, rows) => rows.filter((n, i) => i < step + (more[s.id] ?? 0) || (listed && s.id === group && n.id === row.id))
  async function extend(e, s, by) { const list = e.currentTarget.closest('.body').querySelector('.list'), from = list.children.length; more[s.id] = by === null ? 0 : (more[s.id] ?? 0) + by; await tick(); (by === null ? list.children[0] : list.children[from])?.querySelector('button').focus({ preventScroll: by !== null }) }
  const many = (n, one, more) => `${n} ${n === 1 ? one : more}`

  // ---- Who it is
  const place = $derived([KINDS[company.group].label, [company.city, company.country].filter(Boolean).join(', '), company.founded && `Founded ${company.founded}`].filter(Boolean))
  const about = $derived(company.description?.replace(/ \(\d{4}[-–]\)$/, ''))
  const series = $derived(atlas.series[id]), value = $derived(series?.valuation?.at(-1))
  const trends = $derived([['Valuation', series?.valuation, '', series?.leftOut?.valuation], ['Estimated annualized revenue', series?.revenue, 'The pace at that date, scaled to a full year. Not what it earned in a calendar year.', series?.leftOut?.revenue]].filter(([, p]) => p?.length > 1))
  // An investor's own funding is only a question if we know anything about it.
  const history = $derived(company.group !== 'Investors' || count('funded') > 0 || !!past?.rounds.length)
</script>

<svelte:window bind:innerWidth={wide} onkeydown={key} />

{#snippet proof()}<CompanyProof {atlas} {evidence} {evidenceState} {onretry} {id} {link} links={row.links} record={query.record} onclose={close} onrecord={(record) => go({ record }, true)} onlook={(l) => go({ ...at(l), under: null })} />{/snippet}

<main class={['company', round?.who && 'lit']}>
  <div class="head">
    <p class="place">{#each place as p, i (p)}{i ? ' · ' : ''}{p}{/each}</p>
    <p class="acts">{#if sections.length}<a href="#/sea/{id}">See on Explore</a>{:else}<a href="#/sea">Explore other companies</a>{/if}{#if count('funded')}<a href="#/compare/{id}">Compare investors</a>{/if}</p>
    <h1 style:--letters={Math.max(7, ...name.split(' ').map((w) => w.length))}>{name}</h1>
    {#if about}<p class="about">{about[0].toUpperCase()}{about.slice(1)}.</p>{/if}
    <dl class="facts">
      {#if count('funded') || (!count('backs') && company.group !== 'Investors')}<div><dt>{count('funded') === 1 ? 'Investor' : 'Investors'} on record</dt><dd>{count('funded')}</dd></div>{/if}
      {#if count('backs') && (company.group === 'Investors' || count('backs') > count('funded'))}<div><dt>{count('backs') === 1 ? 'Company' : 'Companies'} it invested in</dt><dd>{count('backs')}</dd></div>{/if}
      {#if value}<div><dt>Valuation, {new Date(value.date).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</dt><dd>{money(value.value)}<a href={value.source} target="_blank" rel="noreferrer">Source{' '}<span class="sr">for the valuation</span></a></dd></div>{/if}
    </dl>
  </div>

  {#if sections.length}
    <div class="jumps">
      <nav aria-label="On this page">{#if history}<a href="#funding-history" onclick={(e) => jump(e, 'funding-history')}>Funding history</a>{/if}{#each sections as s (s.id)}<a href="#tie-{s.id}" onclick={(e) => jump(e, `tie-${s.id}`)}>{s.name} <b>{s.list.length}</b></a>{/each}</nav>
      <div class={['lamp', round?.who && 'strip']}><p role="status">{#if round?.who}<b>{round.brief}</b> {many(round.who.length, 'investor', 'investors')} highlighted{/if}</p>{#if round?.who}<button onclick={unlight}>Clear</button>{/if}</div>
    </div>
  {/if}
  {#if lost}<p class="told" role="status">{NO_RECORD} between {name} and {lost}. That is a gap in our sources, not proof that there is no tie.</p>{/if}
  {#if gone}<p class="told" role="status">The round in this link is no longer in our data, so none is highlighted.</p>{/if}
  {#if !sections.length}<p class="told">We found no sourced link between {name} and another company. That is a gap in our sources, not proof that there is none.</p>{/if}

  {#if history}
    <section class="part" id="funding-history" tabindex="-1" aria-labelledby="name-history">
      <div class="side"><h2 id="name-history">Funding history</h2>{#if past?.rounds.length}<p>Rounds and figures we have a source for. There may be others, so don’t add them up.</p>{/if}</div>
      <div class="body">
        {#if early}{@render proof()}
        {:else if !past && listed}<p class="gap waits">The rounds appear here once the sources have loaded.</p>
        {:else if !past}<EvidenceWait {evidenceState} home="#name-history" {onretry} />
        {:else if past.rounds.length}
          <FundingHistory rounds={past.rounds} place={{ pair: row?.id, link, under, round }} {phone} onpick={pick} onround={light} {proof} />
          {#if past.untold}<p class="gap rest">{many(past.untold, 'more record mentions an investment', 'more records mention an investment')} without saying how large the round was. {past.untold === 1 ? 'It is' : 'They are'} under Investors.</p>{/if}
        {:else if past.untold}<p class="gap">None of our records says how large a round was. {many(past.untold, 'record mentions an investment', 'records mention an investment')} without it, under Investors.</p>
        {:else}<p class="gap">We have no funding round on record for {name}. That is a gap in our sources, not proof that it raised nothing.</p>{/if}
        {#if trends.length}<div class="numbers">{#each trends as [title, points, note, leftOut] (title)}<Trend {title} {points} {note} {leftOut} />{/each}</div>{/if}
      </div>
    </section>
  {/if}

  {#each sections as s (s.id)}{@const rows = rowsOf(s)}{@const some = shown(s, rows)}{@const lit = s.id === 'funded' && round?.who}
    <section class="part" id="tie-{s.id}" tabindex="-1" aria-labelledby="name-{s.id}">
      <div class="side"><h2 id="name-{s.id}"><b>{s.list.length}</b> {s.name}</h2><p>{s.note}</p>{#if lit}<p class="now">{rows.filter((n) => n.hit).length} of {s.list.length} {round.who.length === 1 ? 'is' : 'are'} on record in the {round.brief} round, listed first.</p>{/if}</div>
      <div class="body">
        <ul class="list">{#each some as n (n.id)}{@const on = listed && row.id === n.id && group === s.id}
          <li class={[lit && (n.hit ? 'in' : 'out')]}><button data-id={n.id} aria-expanded={on} class={[on && 'on']} onclick={() => pick(n, s.id)}>
              <span class="name"><i>{n.name}</i></span>{#if !s.cash}<span class="role">{n.role}</span>
              {:else if lit}<span>{n.hit ? [round.brief, round.name ?? round.status].filter(Boolean).join(', ') : 'Not on record in this round'}</span><span class="own">{n.hit ? n.hit.part ?? 'Amount unavailable' : ''}</span>
              {:else}<span>{n.last ? [n.last.brief ?? 'No date', n.last.what].filter(Boolean).join(', ') : ''}</span><span class="own">{n.part ?? ''}</span>{/if}</button>
            {#if on}{@render proof()}{/if}</li>{/each}</ul>
        {#if s.list.length > step}<p class="steps"><span role="status">{some.length} of {s.list.length} shown</span>{#if some.length < s.list.length}<button onclick={(e) => extend(e, s, step)}>Show {Math.min(step, s.list.length - some.length)} more</button>{#if s.list.length - some.length > step}<button onclick={(e) => extend(e, s, 1e3)}>Show all {s.list.length}</button>{/if}{:else}<button onclick={(e) => extend(e, s, null)}>Show fewer</button>{/if}</p>{/if}
      </div>
    </section>
  {/each}

  {#if company.wiki}<p class="onward"><a href={company.wiki} target="_blank" rel="noreferrer">Read about {name} on Wikipedia</a></p>{/if}
</main>

<style>
  .company { max-width: 1440px; margin: 0 auto; padding: 0 40px 56px; }
  button { padding: 0; border: 0; background: none; text-align: left; }
  .head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 32px; padding: 28px 0 24px; }
  .place { font-size: 15px; color: var(--muted); }
  .acts { display: flex; gap: 26px; font-size: 15px; } .acts a { padding-block: 1px; font-weight: 600; color: var(--red); text-decoration: none; } .acts a:hover { text-decoration: underline; text-underline-offset: 4px; }
  h1, .about, .facts { grid-column: 1 / -1; }
  h1 { margin: 6px 0 10px -0.04em; font: 460 clamp(48px, calc(56vw / var(--letters)), 86px)/1 Newsreader, 'Newsreader Backup', Georgia, serif; letter-spacing: -0.03em; }
  .about { font: 420 22px/1.35 Newsreader, 'Newsreader Backup', Georgia, serif; text-wrap: pretty; }
  dd a { display: inline-block; padding: 5px 0; margin-block: -5px; }
  .facts { display: flex; flex-wrap: wrap; gap: 12px 64px; margin-top: 20px; } .facts:empty { display: none; } .facts div { display: flex; flex-direction: column-reverse; justify-content: flex-end; }
  dt { font-size: 14px; color: var(--muted); } dd { font: 460 34px/1.15 Newsreader, 'Newsreader Backup', Georgia, serif; font-variant-numeric: lining-nums; letter-spacing: -0.015em; }
  dd a { margin-left: 10px; font: 500 14px/1 'Libre Franklin', 'Franklin Backup', Arial, sans-serif; letter-spacing: 0; color: var(--muted); }

  .jumps { position: sticky; top: var(--bar); z-index: 3; display: flex; justify-content: space-between; gap: 32px; margin: 0 -40px; padding: 0 40px; border-block: 1px solid var(--edge); background: var(--paper); }
  .jumps nav { display: flex; gap: 32px; min-width: 0; overflow-x: auto; scrollbar-width: none; } .jumps nav a { padding: 11px 0; font-size: 15px; font-weight: 600; text-decoration: none; white-space: nowrap; outline-offset: -2px; } .jumps nav a:hover { text-decoration: underline; text-underline-offset: 5px; } .jumps nav b { margin-left: 4px; font-weight: 500; color: var(--muted); }
  .lamp { display: flex; flex: none; align-items: center; gap: 18px; font-size: 15px; white-space: nowrap; } .lamp b { font-weight: 600; color: var(--red); } .lamp button { min-height: 44px; font-weight: 600; color: var(--red); } .lamp button:hover { text-decoration: underline; text-underline-offset: 4px; }

  .told { margin-top: 18px; padding: 10px 14px; border-left: 3px solid var(--edge); background: var(--sheet); font-size: 15px; }
  .part { display: grid; grid-template-columns: 236px minmax(0, 1fr); gap: 12px 56px; padding: 34px 0 40px; border-bottom: 1px solid var(--rule); scroll-margin-top: calc(var(--bar) + 46px); outline: none; }
  .side { position: sticky; top: calc(var(--bar) + 78px); align-self: start; } .side p { margin-top: 8px; font-size: 14px; line-height: 21px; color: var(--muted); } .side .now { color: var(--ink); }
  h2 { font: 460 28px/1.15 Newsreader, 'Newsreader Backup', Georgia, serif; letter-spacing: -0.015em; } h2 b { margin-right: 4px; font-weight: 460; }
  .body { --wait: 100dvh; min-width: 0; } .gap { max-width: 66ch; font-size: 15px; color: var(--muted); } .waits { min-height: 0; } .rest { max-width: none; padding-top: 14px; border-top: 1px solid var(--rule); }
  .numbers { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap: 32px 56px; margin-top: 30px; }

  .list > li { border-top: 1px solid var(--rule); } .list > li:first-child { border-top-color: var(--ink); }
  .list > li > button { display: grid; grid-template-columns: minmax(200px, 1.2fr) minmax(150px, 1fr) minmax(150px, 1fr); align-items: baseline; gap: 2px 24px; width: 100%; min-height: 46px; padding: 9px 0; font-size: 15px; line-height: 21px; color: var(--muted); }
  .name { min-width: 0; font: 460 20px/1.3 Newsreader, 'Newsreader Backup', Georgia, serif; color: var(--ink); overflow-wrap: anywhere; } i { font-style: normal; } .own { font-weight: 600; color: var(--ink); } .role { grid-column: 2 / -1; }
  .in i { background: var(--mark); box-shadow: -4px 0 var(--mark), 4px 0 var(--mark); } .out .name { color: var(--muted); }
  button:hover i, .on i { text-decoration: underline; text-underline-offset: 5px; } .on i { color: var(--red); text-decoration-thickness: 2px; }
  .steps { display: flex; flex-wrap: wrap; align-items: center; gap: 0 22px; border-top: 1px solid var(--rule); font-size: 14px; color: var(--muted); } .steps button { min-height: 44px; font-size: 15px; font-weight: 600; color: var(--ink); } .steps button:hover { text-decoration: underline; text-underline-offset: 4px; }
  .onward { padding-top: 24px; font-weight: 600; } .onward a { display: inline-block; padding: 3px 0; margin-block: -3px; }

  @media (max-width: 1080px) { .part { grid-template-columns: minmax(0, 1fr); padding: 26px 0 32px; } .side { position: static; } }
  @media (max-width: 899px) {
    .company { padding: 0 20px 40px; } .lit { padding-bottom: 100px; }
    .head { display: flex; flex-direction: column; padding: 18px 0 14px; } .acts { order: 1; gap: 28px; margin-top: 6px; line-height: 44px; }
    h1 { font-size: clamp(38px, calc(146vw / var(--letters)), 66px); text-wrap: balance; } .about { font-size: 20px; } .facts { gap: 10px 34px; margin-top: 14px; } dd { font-size: 28px; } dd a { padding-block: 15px; margin-block: -15px; }
    .jumps { margin: 0 -20px; padding: 0 20px; } .jumps nav { gap: 24px; }
    .lamp:not(.strip) { position: absolute; }
    /* On a phone the way out of a highlight stays at the thumb. */
    .strip { position: fixed; z-index: 4; inset: auto 0 0; justify-content: space-between; padding: 2px 20px calc(2px + env(safe-area-inset-bottom)); border-top: 1px solid var(--edge); background: var(--paper); }
    .list > li > button { grid-template-columns: minmax(0, 1fr); min-height: 60px; } .role { grid-column: 1; }
    .onward a { padding: 0; margin: 0; line-height: 44px; }
  }
</style>
