<script lang="ts">
  // How many companies there are, and why the groups add up to more.
  import { shortName } from './lib/world.js'
  import { overlapOf, type Pair } from './lib/ties.ts'
  import type { Atlas } from './lib/types.ts'
  let { atlas, focus }: { atlas: Atlas; focus: string } = $props()
  const o = $derived(overlapOf(atlas, focus)), doubt = (p: Pair) => p.links.some((l) => l.type === 'unconfirmed') && p.links.some((l) => l.type === 'investment')
  let open = $state(false)
</script>
{#snippet total()}<b>{o.companies} unique {o.companies === 1 ? 'company' : 'companies'}</b>{/snippet}
{#if o.twice}
  <details class="counts" bind:open><summary>{@render total()}&nbsp;· {o.twice} {o.twice === 1 ? 'appears' : 'appear'} in multiple groups. <u>{open ? 'Hide' : 'Show'}</u></summary>
    <p>Each company counts once here, and once in every group it belongs to. That is why the groups add up to {o.entries}.</p>
    <dl>{#each o.sets as [name, list] (name)}<div><dt>{name}</dt><dd>{#each list as p, i (p.id)}{i ? ', ' : ''}{shortName(p.company)}{#if doubt(p)}: one confirmed investment, and one we could not confirm{/if}{/each}</dd></div>{/each}</dl></details>
{:else}<p class="counts">{@render total()}</p>{/if}
<style>
  .counts { padding-top: 9px; font-size: 15px; line-height: 22px; color: var(--muted); } b { font-weight: 600; color: var(--ink); }
  summary { width: fit-content; cursor: pointer; list-style: none; } summary::-webkit-details-marker { display: none; } u { color: var(--ink); font-weight: 600; text-underline-offset: 3px; }
  details p { margin-top: 6px; } dl { margin-bottom: 4px; } dl div { display: grid; grid-template-columns: 190px 1fr; gap: 0 16px; padding: 3px 0; } dd { margin: 0; color: var(--ink); }
  @media (max-width: 899px) { .counts { padding-top: 0; } summary { padding: 11px 0; } p.counts { padding: 11px 0; } dl div { grid-template-columns: 1fr; padding: 5px 0; } }
</style>
