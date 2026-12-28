<script lang="ts">
  // Every investor of either company, one row each, with when each record dates from. The home page shows who; this page shows when,
  // how much, and the source. A wide window lists all three groups, a narrow one shows one at a time.
  import type { Group } from './lib/compare.ts'
  import type { Proof } from './lib/proof.ts'
  import { termsOf } from './lib/proof.ts'
  import { markOf, span } from './lib/timeline.ts'
  interface Person { id: string; name: string }
  interface Props { left: string; right: string; groups: Record<Group, Person[]>; /** For each investor, what we know about the left and the right company. Null until the evidence arrives. */ proofs: Map<string, (Proof | null)[]> | null; group: Group; compact: boolean; beside: boolean; matches: Set<string> | null; selected: string | null; onselect: (id: string) => void; onshow: (group: Group) => void }
  let { left, right, groups, proofs, group, compact, beside, matches, selected, onselect, onshow }: Props = $props()

  const TITLE = $derived<Record<Group, string>>({ shared: 'both companies', leftOnly: `only ${left}`, rightOnly: `only ${right}` })
  const LIST = $derived<Record<Group, string>>({ shared: `Backed both ${left} and ${right}`, leftOnly: `Backed only ${left}`, rightOnly: `Backed only ${right}` })
  const shown = $derived<Group[]>(compact ? [group] : ['shared', 'leftOnly', 'rightOnly'])
  const count = (g: Group) => groups[g].filter((x) => matches?.has(x.id)).length
  const look = (id: string) => (matches ? (matches.has(id) ? 'match' : 'unmatched') : '')
  const marks = $derived(new Map([...(proofs ?? [])].map(([id, two]) => [id, two.map((p) => (p?.records ?? []).map((r) => markOf(r.date)).filter((m) => m !== null))])))
  const years = $derived(span([...marks.values()].flat(2))), long = $derived(years.to - years.from)
  const at = (year: number) => `${((year - years.from) / long) * 100}%`
  const step = $derived(Math.ceil(long / (compact || beside ? 5 : 9)))
  const ticks = $derived(Array.from({ length: long }, (_, i) => years.from + i).filter((y) => (y - years.from) % step === 0))
</script>

{#snippet cell(p: Proof | null | undefined, company: string)}<div class="cell" role="group" aria-label={company}>{#if p}<span>{p.date ?? 'No date'}</span>{#if p.contribution}<b>{p.contribution.value}</b>{#if termsOf(p.contribution)}<small>{termsOf(p.contribution)}</small>{/if}{/if}{:else if proofs}<span class="none-here">none on record</span>{/if}</div>{/snippet}

{#if compact}<div class="groups" role="group" aria-label="Which investors to show">
  {#each [['leftOnly', `only ${left}`], ['shared', 'both'], ['rightOnly', `only ${right}`]] as const as [g, text] (g)}<button aria-pressed={group === g} onclick={() => onshow(g)}><b>{#if matches}{count(g)} <small>of {groups[g].length}</small>{:else}{groups[g].length}{/if}</b> {text}</button>{/each}
</div>{/if}

<div class={['ledger', compact && 'tight', beside && 'beside']}>
  <div class="head" aria-hidden="true">
    <p class="who-is"><span><i class="first"></i>{left}</span><span><i class="second"></i>{right}</span></p>
    <p class="years">{#each ticks as y (y)}<span style:left={at(y)}>{y}</span>{/each}</p>
    <p class="cell">{left}</p><p class="cell">{right}</p>
  </div>
  {#each shown as g (g)}
    <section class={g}>
      {#if !compact}<h2 id="group-{g}"><b>{#if matches}{count(g)} <small>of {groups[g].length}</small>{:else}{groups[g].length}{/if}</b> backed {TITLE[g]}</h2>{/if}
      <!-- Safari stops calling it a list once the bullets are hidden, so the role is said out loud. -->
      <!-- svelte-ignore a11y_no_redundant_roles -->
      <ul role="list" aria-label={LIST[g]}>
        {#each groups[g] as x (x.id)}{@const two = marks.get(x.id)}
          <li class={[look(x.id), selected === x.id && 'lit']}>
            <button class={[look(x.id)]} data-id={x.id} tabindex={matches && !matches.has(x.id) && selected !== x.id ? -1 : 0} aria-pressed={selected === x.id} onclick={() => onselect(x.id)}><span>{x.name}</span></button>
            <div class="track" aria-hidden="true">{#each ticks as y (y)}<u style:left={at(y)}></u>{/each}{#each two ?? [] as list, k}{#each list as m, i (i)}<i class={[k ? 'second' : 'first', !m.exact && 'year']} style:left={at(m.from)} style:width={m.exact ? undefined : `${100 / long}%`}></i>{/each}{/each}</div>
            {@render cell(proofs?.get(x.id)?.[0], left)}{@render cell(proofs?.get(x.id)?.[1], right)}
            <span class="go" aria-hidden="true">{beside || compact ? '→' : 'Evidence →'}</span>
          </li>
        {:else}<li class="empty">No investors in this group.</li>{/each}
      </ul>
    </section>
  {/each}
</div>

<style>
  .ledger { --cols: minmax(190px, 1.1fr) minmax(220px, 2fr) minmax(130px, 0.8fr) minmax(130px, 0.8fr) 92px; }
  .beside { --cols: minmax(180px, 1fr) minmax(160px, 1.2fr) 24px; } .tight { --cols: minmax(0, 1fr) 24px; }
  .head, li { display: grid; grid-template-columns: var(--cols); column-gap: 28px; align-items: center; }
  .head { position: sticky; z-index: 1; top: var(--bar); height: 44px; background: rgb(9 14 31 / 0.88); backdrop-filter: blur(10px); border-bottom: 1px solid var(--edge); font-size: 13px; color: var(--muted); }
  .who-is { display: flex; flex-wrap: wrap; gap: 0 18px; line-height: 18px; } .who-is span { display: flex; align-items: center; gap: 8px; color: var(--ink); font-weight: 600; }
  .years { position: relative; height: 18px; } .years span { position: absolute; }
  .beside .cell, .tight .cell { display: none; }
  h2 { display: flex; align-items: baseline; gap: 0.25em; height: 82px; padding: 40px 0 12px; font: 440 24px/30px Newsreader, 'Newsreader Backup', Georgia, serif; letter-spacing: -0.01em; } section:first-of-type h2 { height: 78px; padding-top: 26px; }
  h2 b { font-weight: 440; color: var(--red); } .shared h2 { font-size: 34px; line-height: 40px; } h2 small { font-size: 0.7em; line-height: 1; vertical-align: baseline; color: var(--muted); }
  li { position: relative; min-height: 46px; border-bottom: 1px solid var(--rule); transition: background 0.15s, opacity 0.15s; }
  li:has(button:hover) { background: var(--soft); }
  li.lit { background: var(--soft); box-shadow: -3px 0 var(--red); }
  button { min-height: 45px; padding: 4px 0; border: 0; background: none; font: 450 19px/24px Newsreader, 'Newsreader Backup', Georgia, serif; text-align: left; }
  li button::after { content: ''; position: absolute; z-index: 1; inset: 0; }
  .lit button, li button:hover { color: var(--red); } .lit { padding-left: 10px; margin-left: -10px; }
  li.unmatched :is(button, .cell) { color: var(--muted); } .unmatched :is(.strip, .go) { opacity: 0.25; }
  .track { position: relative; align-self: stretch; } .track u { position: absolute; top: 0; bottom: 0; width: 1px; background: var(--rule); opacity: 0.6; }
  /* A filled star is the left company, a ring the right one. The shape says it too, not only the colour. */
  .track i, .who-is i { width: 11px; height: 11px; border-radius: 50%; } .track i { position: absolute; top: 50%; transform: translate(-50%, -50%); transition: box-shadow 0.15s; }
  .first { background: var(--red); } .second { border: 2px solid var(--cool); background: var(--paper); }
  .track .first { top: calc(50% - 5px); } .track .second { top: calc(50% + 5px); } .track .year { height: 5px; border-radius: 3px; transform: translateY(-50%); } .track .second.year { border-width: 1px; }
  li:is(.lit, :has(button:hover)) .first { box-shadow: 0 0 14px 1px var(--red); } li:is(.lit, :has(button:hover)) .second { box-shadow: 0 0 14px 1px var(--cool); }
  .cell { font-size: 14px; line-height: 19px; } li .cell { padding: 5px 0; } .cell span { display: block; color: var(--muted); } .cell b { margin-right: 6px; font-weight: 600; } .cell small { font-size: 13px; color: var(--muted); } .cell .none-here { color: var(--edge); }
  .go { font-size: 14px; font-weight: 600; color: var(--red); text-align: right; white-space: nowrap; opacity: 0.8; transition: opacity 0.15s; } li:is(.lit, :has(button:hover)) .go { opacity: 1; }
  .empty { padding: 14px 0; color: var(--muted); }
  .groups { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-block: 1px solid var(--edge); }
  .groups button { display: flex; flex-direction: column; align-items: center; padding: 8px 4px 11px; font: 14px/18px 'Libre Franklin', 'Franklin Backup', Arial, sans-serif; text-align: center; color: var(--muted); }
  .groups b { display: block; font: 480 26px/30px Newsreader, 'Newsreader Backup', Georgia, serif; color: var(--ink); } .groups small { font-size: 14px; color: var(--muted); }
  .groups [aria-pressed='true'] { color: var(--ink); font-weight: 600; box-shadow: inset 0 -3px var(--red); } .groups [aria-pressed='true'] b { color: var(--red); } .groups button:focus-visible { outline-offset: -2px; }
  /* On a phone the name and its track share one row, the track underneath. */
  .tight .head { grid-template-columns: 1fr; height: 62px; align-content: center; row-gap: 4px; } .tight .years { margin-right: 52px; }
  .tight li { min-height: 72px; } .tight li button { grid-column: 1; min-height: 44px; padding: 8px 0 0; overflow-wrap: anywhere; } .tight .track { grid-area: 2 / 1; height: 28px; align-self: end; } .tight .go { grid-area: 1 / 2 / 3 / 3; }
</style>
