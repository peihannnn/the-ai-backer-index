<script lang="ts">
  // The strip at the foot of the map: what is chosen, and how much of what we know about a company is drawn.
  import { claimOf, openingRecord, partOf, readLink } from './lib/explore.js'
  import { shortName } from './lib/world.js'
  import TieGlyph from './TieGlyph.svelte'
  import { across, lineOf, oneWay, type Neighbour, type Reach } from './lib/ties.ts'
  import type { Atlas, EvidenceRecord, Link } from './lib/types.ts'
  interface Props {
    atlas: Atlas; evidence: EvidenceRecord[] | null; focus: string; name: string; phone: boolean
    /** The chosen tie, while its evidence is closed. */ link: Link | null; record?: string
    /** The company being looked at, who else it is tied to, and where on the page each of those is. */ act: string | null; reach: Reach | null; where: Record<string, string>
    /** False where it can't be chosen from: only pointed at. */ fixed: boolean
    folded: boolean; high: number; onread: () => void; onclear: () => void; onopen: (id: string) => void; ontake: (id: string) => void
  }
  let { atlas, evidence, focus, name, phone, link, record, act, reach, where, fixed, folded = $bindable(), high = $bindable(), onread, onclear, onopen, ontake }: Props = $props()
  let open = $state(false)
  const called = (id: string) => shortName(atlas.byId.get(id)), who = $derived(act && called(act)), folds = $derived(phone && !!link)
  const now = $derived(link && evidence ? readLink(atlas, evidence, link).find((r: { key: string }) => r.key === record) ?? openingRecord(atlas, evidence, link) : null)
  // Folded, there is room for the other company's name and which way the line runs. The one in the middle is on the page.
  const count = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`
  const note = $derived(link && [now?.brief, now?.what, link.type === 'investment' && now && (now.contribution ? `Contribution: ${partOf(now)}` : partOf(now)), count(link.evidence.length, 'record', 'records')].filter(Boolean).join(' · '))
  const off = $derived(reach?.here.filter((n) => (where[n.company.id] ?? 'in view') !== 'in view').length ?? 0)
  const names = $derived(reach?.here.map((n) => shortName(n.company)) ?? []), undrawn = $derived(reach ? reach.hidden.length + reach.beyond : 0)
  const says = (n: Neighbour) => n.links.map((l) => claimOf(atlas, l)).join('; ')
  $effect(() => { void act; open = false })
  function take(id: string) { if (phone) open = false; ontake(id) }
</script>

{#snippet rows(list: Neighbour[], hint: (n: Neighbour) => string | undefined)}<ul>{#each list as n (n.company.id)}<li><button onclick={() => take(n.company.id)}>{shortName(n.company)}{#if hint(n)}<i>{hint(n)}</i>{/if}</button><span>{says(n)}</span></li>{/each}</ul>{/snippet}

<section class={['strip', link && 'chosen', folds && folded && 'folded']} aria-label="About the company you are looking at" bind:clientHeight={high}>
  {#if link}
    <div class="choice"><div role="status">{#if folds && folded}<p class="claim"><span class="sr">{claimOf(atlas, link)}</span>{#if link.to === focus}<span aria-hidden="true">{called(link.from)}</span>{/if}<TieGlyph kind={lineOf(link)} arrow={oneWay(link)} wide={28} lit />{#if link.to !== focus}<span aria-hidden="true">{called(link.to)}</span>{/if}</p>
      {:else}<p class="claim"><TieGlyph kind={lineOf(link)} arrow={oneWay(link)} lit /><span>{claimOf(atlas, link)}</span></p><p class="record">{note}</p>{/if}</div>
      <div class="corner">{#if folds}<button aria-expanded={!folded} aria-label={folded ? 'Show details' : 'Hide details'} onclick={() => (folded = !folded)}>{folded ? 'Show' : 'Hide'}</button>{/if}<button aria-label="Clear the choice" onclick={onclear}>Clear</button></div>
      {#if !(folds && folded)}<div class="acts"><button class="go" onclick={onread}>Read the evidence</button><button class="on" onclick={() => onopen(across(link, focus))}>Explore {called(across(link, focus))}</button></div>{/if}</div>
  {/if}
  {#if !(folds && folded)}
    {#if act && reach}
      <div class="reach"><p aria-live="polite">
        {#if !reach.all}We have no other recorded connections for <b>{who}</b>. That is a gap in our sources, not proof that there are none.
        {:else if phone}<b>{who}:</b> {count(reach.all, 'other recorded connection', 'other recorded connections')}. {#if reach.here.length}{reach.here.length} on this page{#if off}, {off < reach.here.length ? `${off} off screen` : off === 1 ? 'off screen' : 'all off screen'}{/if}.{#if undrawn}{' '}{undrawn} not drawn.{/if}{:else}None is on this page.{/if}
        {:else}<b>{who}</b> has {count(reach.all, 'other recorded connection', 'other recorded connections')}. {#if names.length}{names.length} drawn here{off ? ` (${off} off screen)` : ''}: {names.slice(0, 4).join(', ')}{names.length > 4 ? ` and ${names.length - 4} more` : ''}.{:else}None is drawn here.{/if}<br />
          {#if undrawn}Not drawn: {[reach.hidden.length && `${reach.hidden.length} also connected to ${name}`, reach.beyond && `${reach.beyond} with no recorded tie to ${name}`].filter(Boolean).join(', ')}.{:else}That is all we have on record.{/if}{/if}</p>
        {#if fixed && reach.all}<button class="toggle" aria-expanded={open} onclick={() => (open = !open)}>{open ? 'Hide them' : 'See them'}</button>{/if}</div>
      {#if open && fixed}<div class="all">
        {#if reach.here.length}<h2>On this map</h2>{@render rows(reach.here, (n) => where[n.company.id])}{/if}
        {#if reach.hidden.length}<h2>Also connected to {name}, not drawn</h2>{@render rows(reach.hidden, () => 'add to the map')}{/if}
        {#if reach.beyond}<p>{count(reach.beyond, 'more company has', 'more companies have')} no recorded tie to {name}. <button onclick={() => onopen(act)}>Explore {who}</button> to see {reach.beyond === 1 ? 'it' : 'them'}.</p>{/if}
        <p>These are the connections in our sources. There may be others.</p></div>{/if}
    {:else}<p class="rest">Point at a name, or move with the arrow keys, to see its other recorded connections. Choose it to read the evidence.</p>{/if}
  {/if}
</section>

<style>
  .strip { position: sticky; z-index: 3; bottom: 0; margin: 0 -40px; padding: 10px 40px; border-top: 1px solid var(--rule); background: var(--paper); font-size: 15px; line-height: 22px; color: var(--muted); }
  .chosen { --back: var(--sheet); border-color: var(--ink); background: var(--sheet); } .reach, .rest { min-height: 44px; } .rest { display: flex; align-items: center; }
  .choice { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: 4px 20px; margin-bottom: 8px; padding-bottom: 8px; border-bottom: 1px solid var(--rule); }
  .claim { display: flex; align-items: center; gap: 12px; font: 460 21px/1.25 Newsreader, 'Newsreader Backup', Georgia, serif; color: var(--ink); } .record { font-size: 14px; }
  .acts { grid-column: 2; grid-row: 1; display: flex; align-items: center; gap: 20px; } .corner { display: flex; gap: 16px; }
  b { color: var(--ink); } button { min-height: 44px; padding: 0; border: 0; background: none; font-size: 15px; font-weight: 600; color: var(--ink); } button:hover { text-decoration: underline; text-underline-offset: 4px; } .go { padding: 0 18px; background: var(--ink); color: var(--sheet); }
  .reach { display: flex; justify-content: space-between; align-items: center; gap: 0 28px; } .toggle { flex: none; }
  .all { max-height: min(40dvh, 340px); overflow-y: auto; overscroll-behavior: contain; margin-top: 6px; border-top: 1px solid var(--rule); } h2 { margin-top: 10px; font: 600 14px/20px 'Libre Franklin', 'Franklin Backup', Arial, sans-serif; letter-spacing: 0; color: var(--ink); }
  li { display: grid; grid-template-columns: minmax(200px, 300px) 1fr; align-items: center; gap: 0 20px; border-bottom: 1px solid var(--rule); } li button { text-align: left; font: 480 18px/1.2 Newsreader, 'Newsreader Backup', Georgia, serif; } i { margin-left: 10px; font: 400 14px/1 'Libre Franklin', 'Franklin Backup', Arial, sans-serif; color: var(--muted); }
  .all p { padding: 4px 0; } .all p button { text-decoration: underline; text-underline-offset: 3px; }
  @media (max-width: 899px) {
    .strip { margin: 0 -20px; padding: 6px 20px calc(6px + env(safe-area-inset-bottom)); } .choice { grid-template-columns: minmax(0, 1fr) auto; gap: 4px 14px; margin-bottom: 4px; padding-bottom: 6px; } .claim { font-size: 18px; } .record { line-height: 20px; }
    .corner { align-self: start; } .acts { grid-column: 1 / -1; grid-row: 2; gap: 16px; min-width: 0; } .go { flex: none; padding: 0 14px; } .on { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .reach { gap: 14px; font-size: 14px; line-height: 20px; } li { grid-template-columns: 1fr; padding-bottom: 8px; } .all { max-height: 34dvh; }
    /* Folded, the choice is still named, and still chosen. */
    .folded { padding-block: 2px calc(2px + env(safe-area-inset-bottom)); } .folded .choice { margin: 0; padding: 0; border: 0; } .folded .corner { align-self: center; } .folded .claim { gap: 9px; line-height: 1.1; overflow-wrap: anywhere; }
  }
  @media (max-width: 360px) { .corner { gap: 12px; } .strip:not(.folded) .corner { flex-direction: column; gap: 0; } .acts { gap: 11px; } .acts button { font-size: 14px; } .go { padding: 0 9px; } }
  @media (max-width: 899px) and (max-height: 620px) { .claim { font-size: 17px; } .choice { gap: 2px 14px; padding-bottom: 4px; } .all { max-height: 26dvh; } }
</style>
