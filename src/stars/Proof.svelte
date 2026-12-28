<script>
  // What we hold on one investor's money in the two companies: the words, and where they were printed.
  import { recordKey } from '../lib/explore.js'
  import { goneNotice } from '../lib/shared.ts'
  import Records from './Records.svelte'
  let { pair, of } = $props()
  const named = (g, tie) => { const key = pair.keys[g]; return key ? (tie?.records.find((r) => recordKey(r) === key) ?? 'gone') : null }
</script>
{#each ['a', 'b'] as g}{@const tie = pair[g].by.get(of.i)}{@const asked = named(g, tie)}{#if asked === 'gone'}<p class="k-caveat" role="status">{goneNotice(pair[g].name, !!tie)}</p>{/if}{#if tie}<section data-side={g}>
  <h3 style:color={g === 'a' ? 'var(--rose)' : 'var(--blue)'}>{tie.b.name} <small>{of[g].say}</small></h3><Records {tie} most={1} first={asked} /></section>{/if}{/each}
<style>
  section + section { margin-top: 18px; } h3 { margin-bottom: 7px !important; font-size: 21px; font-style: italic; } small { margin-left: 8px; font-size: 15.5px; color: var(--dim); font-style: normal; letter-spacing: 0; }
</style>
