<script>
  // Throwaway: five formats to choose from, drawn from the real data.
  import Constellations from './Constellations.svelte'
  import Compare from './Compare.svelte'
  import CompareBeams from './CompareBeams.svelte'
  import Wings from './Wings.svelte'
  import StarChart from './StarChart.svelte'
  import Universe from './Universe.svelte'
  import Rounds from './Rounds.svelte'
  import Backers from './Backers.svelte'
  let { atlas, evidence } = $props()
  const VIEWS = [['colour', 'Home 1 · Colour'], ['shapes', 'Home 2 · Constellations'], ['both', 'Home 3 · Star chart'], ['compare', 'Compare · Beams'], ['charts', 'Compare · Charts (before)']]
  let view = $state(new URLSearchParams(location.search).get('view') ?? 'colour')
  const show = (id) => { view = id; history.replaceState(null, '', `?view=${id}`) }
</script>
<div class="p-bar">{#each VIEWS as [id, name]}<button class={[view === id && 'p-on']} onclick={() => show(id)}>{name}</button>{/each}</div>
{#if view === 'compare'}<CompareBeams {atlas} {evidence} />{:else if view === 'charts'}<Compare {atlas} {evidence} />{:else if view === 'rounds'}<Wings {atlas} {evidence} />{:else if view === 'stream'}<Rounds {atlas} {evidence} />{:else if view === 'backers'}<Backers {atlas} />{:else if view === 'both'}<StarChart {atlas} {evidence} />{:else if view === 'shapes'}<Constellations {atlas} />{:else}{#key view}<Universe {atlas} mode={view} />{/key}{/if}
<style>
  :global(body) { margin: 0; background: #07060f !important; overflow: hidden; }
  .p-bar { position: fixed; z-index: 9; top: 14px; right: 18px; display: flex; gap: 2px; padding: 4px; border: 1px dashed #fff4; border-radius: 20px; background: #000a; }
  .p-bar button { height: 28px; padding: 0 11px; border: 0; border-radius: 14px; background: none; color: #fffb; font-size: 12px; } .p-bar .p-on { background: #fff; color: #111; font-weight: 600; }
</style>
