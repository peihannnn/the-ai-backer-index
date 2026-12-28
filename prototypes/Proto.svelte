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
  import Home from './atlas/Home.svelte'
  import Double from './atlas/Double.svelte'
  import Bridge from './atlas/Bridge.svelte'
  import Catalogue from './atlas/Catalogue.svelte'
  let { atlas, evidence } = $props()
  const VIEWS = [['home', 'Home'], ['double', 'Compare 1 · Double constellation'], ['bridge', 'Compare 2 · Orbital bridge'], ['catalogue', 'Compare 3 · Star catalogue'], ['both', 'Earlier Home'], ['compare', 'Earlier Compare']]
  let view = $state(new URLSearchParams(location.search).get('view') ?? 'home')
  const NEW = { home: Home, double: Double, bridge: Bridge, catalogue: Catalogue }, Page = $derived(NEW[view])
  const show = (id) => { view = id; const was = new URLSearchParams(location.search), q = new URLSearchParams({ view: id }); for (const k of ['a', 'b']) if (was.has(k)) q.set(k, was.get(k)); history.replaceState(null, '', `?${q}`) }
</script>
<div class={['p-bar', NEW[view] && 'p-low']}>{#each VIEWS as [id, name]}<button class={[view === id && 'p-on']} onclick={() => show(id)}>{name}</button>{/each}</div>
{#if Page}<Page {atlas} {evidence} />{:else if view === 'compare'}<CompareBeams {atlas} {evidence} />{:else if view === 'charts'}<Compare {atlas} {evidence} />{:else if view === 'rounds'}<Wings {atlas} {evidence} />{:else if view === 'stream'}<Rounds {atlas} {evidence} />{:else if view === 'backers'}<Backers {atlas} />{:else if view === 'both'}<StarChart {atlas} {evidence} />{:else if view === 'shapes'}<Constellations {atlas} />{:else}{#key view}<Universe {atlas} mode={view} />{/key}{/if}
<style>
  :global(body) { margin: 0; background: #07060f !important; overflow: hidden; }
  .p-bar { position: fixed; z-index: 9; top: 14px; right: 18px; display: flex; gap: 2px; padding: 4px; border: 1px dashed #fff4; border-radius: 20px; background: #000a; }
  .p-low { top: auto; right: auto; left: 50%; bottom: 4px; transform: translateX(-50%); padding: 1px; border-color: #fff2; white-space: nowrap; } .p-low button { height: 25px !important; }
  .p-bar button { height: 28px; padding: 0 11px; border: 0; border-radius: 14px; background: none; color: #fffb; font-size: 12px; } .p-bar .p-on { background: #fff; color: #111; font-weight: 600; }
</style>
