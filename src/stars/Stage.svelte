<script>
  // The frame of every star page. Wide windows get one 1600 x 900 picture, scaled to fit; narrow ones a page that scrolls.
  import Night from './Night.svelte'
  import { flows, view } from './view.svelte.js'
  import './atlas.css'
  let { haze, page, children } = $props()
  const flow = $derived(flows()), fit = $derived(Math.min(view.w / 1600, view.h / 900))
</script>
<Night {haze} />
<main class={['k', `k-${page}`, flow ? 'k-flow' : 'k-stage']} style:transform={flow ? null : `translate(-50%, -50%) scale(${fit})`}>{@render children()}</main>
