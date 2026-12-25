<script lang="ts">
  // The homepage asks one question. Its headline is a sentence you can edit, and the drawing hangs from the two names in it.
  // The pair is in the address, #/?left=<id>&right=<id>, so Back returns to it and a link can share it.
  import { tick } from 'svelte'
  import CompanyPicker from './CompanyPicker.svelte'
  import Coverage from './Coverage.svelte'
  import GuidedQuestions from './GuidedQuestions.svelte'
  import PairDrawing from './PairDrawing.svelte'
  import { homeAddress, pairFrom, summarize, type Pair } from './lib/summary.ts'
  import type { Atlas } from './lib/types.ts'
  interface Props { atlas: Atlas; query: Record<string, string> }
  let { atlas, query }: Props = $props()

  const pair = $derived(pairFrom(atlas, query)), summary = $derived(summarize(atlas, pair))
  // A phone's window gets taller when its address bar slides away. Counting that would move the names while you scroll.
  const room = () => ({ w: document.documentElement.clientWidth, h: innerHeight })
  let win = $state(room())
  function resized() { const now = room(); if (now.w !== win.w || now.w >= 900) win = now }
  const phone = $derived(win.w < 900), clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
  // The first screen has to hold the question, the drawing and the main button. So the headline follows the window's
  // width and height, and the drawing names as many shared investors as there is room for. `rest` is everything else.
  const size = $derived(phone ? clamp(win.w * 0.138, 40, 62) : Math.floor(Math.min(98, win.w * 0.068, win.h * 0.118)))
  const row = $derived(phone ? 40 : win.h < 800 ? 32 : 36), rest = $derived((phone ? 368 : 328) + size * 2.04)
  const most = $derived(clamp(Math.floor((win.h - rest) / row), phone ? 3 : 4, phone ? 6 : 8))
  // Room left over goes above the headline.
  const air = $derived(clamp((win.h - rest - most * row) / 2, 0, phone ? 24 : 36))

  let pickers = $state<CompanyPicker[]>([])
  const pick = (side: number, id: string) => { location.hash = homeAddress(side ? { ...pair, right: id } : { ...pair, left: id }) }
  // A guided pair moves into the headline only when asked to. The headline is then where the page goes on.
  let headline = $state<HTMLElement>()
  function use(chosen: Pair) {
    addEventListener('hashchange', async () => {
      await tick()
      scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
      headline?.focus({ preventScroll: true })
    }, { once: true })
    location.hash = homeAddress(chosen)
  }
</script>

<svelte:window onresize={resized} />
<main class="front">
  <div class="opening">
  <h1 bind:this={headline} tabindex="-1" style:font-size="{phone ? clamp(win.w * 0.09, 28, 62) : size}px" style:margin-top="{air}px" aria-label="Who invested in both {summary.names[0]} and {summary.names[1]}?">Who invested in both</h1>
  <PairDrawing {summary} {most} {row} big={size} onchange={(side) => pickers[side]?.show()} />
  {#each [pair.right, pair.left] as other, side (side)}<CompanyPicker bind:this={pickers[side]} {atlas} {other} onpick={(id) => pick(side, id)} />{/each}
  </div>
  <GuidedQuestions {atlas} current={summary} {phone} onuse={use} />
  <Coverage {atlas} />
</main>

<style>
  /* Just after a phone is turned, the old drawing is still too wide. Unclipped, the phone would zoom out to fit it and report the wrong size. */
  .front { max-width: 1504px; margin: 0 auto; padding: 0 64px; overflow-x: clip; }
  h1 { width: fit-content; padding-top: 4px; font: 460 98px/1.02 Newsreader, 'Newsreader Backup', Georgia, serif; letter-spacing: -0.03em; white-space: nowrap; }
  @media (max-width: 899px) { .front { padding: 0 20px; } h1 { padding-top: 6px; } }
  @media (max-width: 359px) { .front { padding-inline: 16px; } }
</style>
