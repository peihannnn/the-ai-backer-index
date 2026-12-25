<script>
  // A company's rounds, latest first. A round's size, its valuation and one investor's part are three different things, each in its own place.
  // place: what the address says is open and highlighted. proof: draws the evidence, under the round it was opened from.
  let { rounds, place, phone, onpick, onround, proof } = $props()
  let all = $state({})
  const many = (n, one, more) => `${n} ${n === 1 ? one : more}`
  const title = (r) => (r.name ? [r.name, r.status?.toLowerCase()].filter(Boolean).join(', ') : r.status ?? (r.who ? 'Funding round' : 'Company figures'))
  const under = (r) => place.under === r && !!place.link
  // A chosen investor, or one of the highlighted round, is never left behind "Show all".
  const some = (r) => (all[r.key] ? r.who : r.who.filter((n, i) => i < (phone ? 5 : 8) || (under(r) && n.id === place.pair) || (place.round && place.round !== r && hit(n))))
  const hit = (n) => !!place.round?.who?.some((w) => w.id === n.id)
</script>

{#snippet named(n, r, group)}{@const on = under(r) && place.pair === n.id && place.link.type === n.link.type}<button data-id={n.id} aria-expanded={on} class={[on && 'on', group === 'funded' && hit(n) && 'hit']} onclick={() => onpick(n, group, r)}><i>{n.name}</i></button>{/snippet}

<ol>
  {#each rounds as r (r.key)}
    <li data-round={r.key} class={[place.round === r && 'chosen']}>
      <div class="when"><h3>{r.brief ?? 'No date'}</h3><p>{title(r)}{r.reported ? ', press report' : ''}</p>
        {#if r.who}<button class="light" aria-pressed={place.round === r} onclick={() => onround(place.round === r ? null : r)}>{place.round === r ? 'Clear highlight' : 'Highlight investors'}<span class="sr">, {r.when}</span></button>{/if}</div>
      <div class="size">{#if r.total}<b>{r.total.value}</b><small>{r.who || r.parts.length ? 'Round size' : 'Raised'}{r.total.terms ? `, ${r.total.terms}` : ''}</small>{:else}<span>Size unavailable</span>{/if}</div>
      <div class="valued">{#if r.valuation}<b>{r.valuation.value}</b><small>Valuation{r.valuation.terms ? `, ${r.valuation.terms}` : ''}{#if r.valuedBy}, <a href={r.valuedBy} target="_blank" rel="noreferrer">from another source</a>{/if}</small>{:else}<span>Valuation unavailable</span>{/if}</div>
      <div class="took">
        {#if r.who}
          <p>{many(r.who.length, 'investor', 'investors')} on record{r.who.some((n) => n.part) ? ', with their own part where a source gives it' : ''}</p>
          <ul>{#each some(r) as n (n.id)}<li>{@render named(n, r, 'funded')}{#if n.part}<small>{n.part}</small>{/if}</li>{/each}</ul>
          {#if some(r).length < r.who.length || all[r.key]}<button class="more" onclick={() => (all[r.key] = !all[r.key])}>{all[r.key] ? 'Show fewer' : `Show all ${r.who.length}`}</button>{/if}
          {#each r.doubts as d (d.id)}<p class="doubt">{@render named(d, r, 'other')} <span>Unconfirmed in this round, and not counted.</span></p>{/each}
          {#if r.before}<p class="doubt">Announced in {r.before.date} at {r.before.total.value}{r.before.valuation ? `, ${r.before.valuation.value} ${r.before.valuation.terms ?? ''}` : ''}. The same round, counted once.</p>{/if}
        {:else if r.near.length}
          <p>Named in records of this round, without its size</p>
          <ul>{#each r.near as n (n.id)}<li>{@render named(n, r, 'funded')}{#if n.part}<small>{n.part}</small>{/if}</li>{/each}</ul>
        {:else}<p>No investors on record for these figures.</p>{/if}
        {#if r.parts.length}<p class="doubt">Reported in stages: {new Intl.ListFormat('en').format(r.parts.map((p) => `${p.sum} in ${p.when}`))}. Parts of the same round, counted once.</p>{/if}
        {#if r.source}<p><a href={r.source} target="_blank" rel="noreferrer">Source{' '}<span class="sr">for the figures of {r.when}</span></a></p>{/if}
      </div>
      {#if under(r)}<div class="under">{@render proof()}</div>{/if}
    </li>
  {/each}
</ol>

<style>
  button { padding: 0; border: 0; background: none; text-align: left; } button:hover { text-decoration: underline; text-underline-offset: 5px; }
  ol > li { display: grid; grid-template-columns: 158px 158px 158px minmax(0, 1fr); gap: 4px 28px; padding: 18px 0 20px; border-top: 1px solid var(--rule); scroll-margin-top: calc(var(--bar) + 56px); }
  ol > li:first-child { border-top-color: var(--ink); }
  .chosen { box-shadow: -14px 0 var(--paper), -17px 0 var(--red); }
  h3 { font: 460 24px/36px Newsreader, 'Newsreader Backup', Georgia, serif; letter-spacing: -0.01em; } .chosen h3 { color: var(--red); }
  p, small, .size span, .valued span { font-size: 14px; line-height: 20px; color: var(--muted); } small { display: block; }
  b { display: block; font: 460 32px/36px Newsreader, 'Newsreader Backup', Georgia, serif; font-variant-numeric: lining-nums; letter-spacing: -0.015em; } .valued b { font-size: 24px; } .size span, .valued span { line-height: 36px; }
  .light, .more { min-height: 36px; font-size: 14px; font-weight: 600; } .chosen .light { color: var(--red); }
  .took > p:first-child { padding-top: 9px; }
  ul { display: flex; flex-wrap: wrap; gap: 0 22px; } ul li { display: flex; align-items: baseline; gap: 7px; max-width: 100%; }
  ul button { font: 460 19px/30px Newsreader, 'Newsreader Backup', Georgia, serif; overflow-wrap: break-word; } i { font-style: normal; }
  /* Taking part in the highlighted round is marked behind the name. Red type is only for what is open. */
  .hit i { background: var(--mark); box-shadow: -4px 0 var(--mark), 4px 0 var(--mark); }
  .on { color: var(--red); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; }
  .doubt { margin-top: 6px; } .doubt button { min-height: 24px; font-size: 14px; font-weight: 600; color: var(--ink); text-decoration: underline dashed; text-underline-offset: 4px; } .doubt .on { color: var(--red); }
  /* Tall enough to hit, without moving anything around it. */
  .took a, .valued a { display: inline-block; padding: 2px 0; margin: -2px 0; }
  .under { grid-column: 1 / -1; min-width: 0; margin: 12px 0 0 20px; }
  @media (max-width: 1240px) { ol > li { grid-template-columns: repeat(3, minmax(0, 1fr)); } .took { grid-column: 1 / -1; } }
  @media (max-width: 899px) {
    ol > li { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); padding: 12px 0 16px; }
    .when { grid-column: 1 / -1; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 0 12px; } .light { min-height: 44px; }
    .size b, .valued b { font-size: 28px; } .size span, .valued span { line-height: 24px; }
    ul li { width: 100%; justify-content: space-between; } ul button, .more, .doubt button { min-height: 44px; } ul small { text-align: right; }
    .took a, .valued a { padding: 4px 0 20px; margin: -4px 0 -20px; }
    .chosen { box-shadow: -11px 0 var(--paper), -14px 0 var(--red); } .under { margin-left: 0; }
  }
  @media (max-width: 420px) { .when { grid-template-columns: minmax(0, 1fr) auto; } .when p { grid-column: 1; grid-row: 2; } .light { grid-column: 2; grid-row: 1 / 3; } }
</style>
