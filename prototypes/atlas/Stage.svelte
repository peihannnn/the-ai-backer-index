<script>
  // A 1600 x 900 page, scaled to the window. The strip below it belongs to the mockup's own menu.
  import Sky from './Sky.svelte'
  import './atlas.css'
  let { haze, page, children } = $props()
  let w = $state(innerWidth), h = $state(innerHeight)
  const STRIP = 36, fit = $derived(Math.min(w / 1600, (h - STRIP) / 900))
</script>
<svelte:window bind:innerWidth={w} bind:innerHeight={h} />
<Sky {haze} />
<main class="k k-{page}" style:top="{(h - STRIP) / 2}px" style:transform="translate(-50%, -50%) scale({fit})">{@render children()}</main>
