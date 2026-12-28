<script>
  // The frame of every star page. Wide windows get one 1600 x 900 picture, scaled to fit under the header; narrow ones a page that scrolls.
  import Night from './Night.svelte'
  import { flows, view } from './view.svelte.js'
  import './atlas.css'
  let { haze, page, children } = $props()
  const flow = $derived(flows()), BAR = 68, TOP = 62 // the header's height, and the empty strip above every picture that may lie behind it
  const room = $derived(view.h - BAR), fit = $derived(Math.min(view.w / 1600, room / (900 - TOP)))
  const x = $derived((view.w - 1600 * fit) / 2), y = $derived(BAR + (room - (900 - TOP) * fit) / 2 - TOP * fit)
</script>
<Night {haze} />
<main class={['k', `k-${page}`, flow ? 'k-flow' : 'k-stage']} style:transform={flow ? null : `translate(${x}px, ${y}px) scale(${fit})`}>{@render children()}</main>
