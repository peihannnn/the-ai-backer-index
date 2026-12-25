<script lang="ts">
  // Five ready-made questions, each answered by a small drawing of its own. Looking through them never touches the visitor's pair:
  // only "Use this pair in the headline" does. A wide window shows the drawing beside the list, a narrow one under the question.
  import { tick } from 'svelte'
  import PairDrawing from './PairDrawing.svelte'
  import { intended, keyboardIn } from './lib/pointing.ts'
  import { QUESTIONS } from './lib/questions.ts'
  import { summarize, type Pair, type Summary } from './lib/summary.ts'
  import type { Atlas } from './lib/types.ts'
  interface Props { atlas: Atlas; current: Summary; phone: boolean; onuse: (pair: Pair) => void }
  let { atlas, current, phone, onuse }: Props = $props()

  const answers = $derived(QUESTIONS.map((q) => ({ ...q, summary: summarize(atlas, q) })))
  // null is a list with every question closed, which only a narrow window has. The first question is the headline's own pair.
  let shown = $state<number | null>(null)
  const open = $derived(shown ?? (phone ? null : 1)), preview = $derived(open === null ? null : answers[open]!)
  const same = (s: Pair) => [s.left, s.right].sort().join() === [current.left, current.right].sort().join()

  // Worked out from the open preview, so what a screen reader hears can't differ from what is shown. Silent until something is opened.
  const announced = $derived.by(() => {
    if (shown === null || !preview) return ''
    const { names, shared, total } = preview.summary
    return `Preview: ${shared.length} of ${total} investors on record backed both ${names[0]} and ${names[1]}.`
  })

  async function choose(e: MouseEvent & { currentTarget: HTMLElement }, i: number) {
    forget()
    const button = e.currentTarget, y = button.getBoundingClientRect().top
    shown = phone && open === i ? null : i
    if (!phone) return
    // Closing a drawing higher up must not move the question that was tapped.
    await tick(); scrollBy({ top: button.getBoundingClientRect().top - y, behavior: 'instant' })
  }
  // Moving the mouse onto a question previews it. Crossing one on the way to the drawing does not, and neither does a question that
  // scrolls beneath a still mouse. A preview the keyboard is in stays until something is clicked.
  let wait = 0, aimed: number | null = null, beside = $state<HTMLElement>()
  function forget() { clearTimeout(wait); aimed = null }
  function point(e: PointerEvent, i: number) {
    if (phone || aimed === i || !intended(e)) return
    forget()
    if (open === i || keyboardIn(beside)) return
    aimed = i; wait = window.setTimeout(() => { aimed = null; if (!keyboardIn(beside)) shown = i }, 90)
  }
  $effect(() => forget)
</script>

<svelte:window onkeydown={forget} onscroll={forget} />

{#snippet drawing({ summary }: { summary: Summary })}
  <p class="state">{same(summary) ? 'The same pair as in the headline.' : `Preview. The headline still compares ${current.names[0]} and ${current.names[1]}.`}</p>
  {#key summary.left + summary.right}<div class="arrive"><PairDrawing {summary} most={5} big={34} row={phone ? 40 : 28} /></div>{/key}
  {#if !same(summary)}<button class="take" onclick={() => onuse(summary)}>Use this pair in the headline</button>{/if}
{/snippet}

<section class="guided" aria-labelledby="guided-title">
  <div>
    <h2 id="guided-title">Five questions for the index</h2>
    <ol>{#each answers as { ask, summary }, i (ask)}<li>
      <button class={['choice', open === i && 'current']} aria-expanded={phone ? open === i : undefined} aria-pressed={phone ? undefined : open === i} onclick={(e) => choose(e, i)} onpointermove={(e) => point(e, i)} onpointerleave={forget}>
        <span class="wording">{ask}</span><span class="duo">{summary.names[0]} and {summary.names[1]}</span><span class="answer"><b>{summary.shared.length}</b><small>{' '}of {summary.total}</small></span></button>
      {#if phone && open === i}<div class="inline">{@render drawing(answers[i]!)}</div>{/if}
    </li>{/each}</ol>
    <p class="reading">Numbers show investors on record for both, out of all investors on record for either.</p>
  </div>
  {#if !phone && preview}<div class="beside" bind:this={beside} role="region" aria-label="Preview of a guided comparison">{@render drawing(preview)}</div>{/if}
  <p class="sr" role="status">{announced}</p>
</section>

<style>
  .guided { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 520px); gap: 88px; margin-top: 112px; }
  h2 { font: 460 42px/1.08 Newsreader, 'Newsreader Backup', Georgia, serif; letter-spacing: -0.02em; text-wrap: balance; }
  ol { margin-top: 26px; border-top: 1px solid var(--ink); overflow-anchor: none; } li { border-bottom: 1px solid var(--rule); }
  button { border: 0; background: none; text-align: inherit; }
  .choice { display: grid; grid-template-columns: 1fr auto; gap: 2px 24px; width: 100%; padding: 19px 0 18px; }
  .wording { font: 460 27px/32px Newsreader, 'Newsreader Backup', Georgia, serif; letter-spacing: -0.01em; text-wrap: balance; }
  .duo { grid-row: 2; font-size: 15px; line-height: 22px; color: var(--muted); }
  .answer { grid-column: 2; grid-row: 1 / 3; align-self: center; white-space: nowrap; } .answer b { font: 460 42px/1 Newsreader, 'Newsreader Backup', Georgia, serif; font-variant-numeric: lining-nums; } .answer small { font-size: 14px; color: var(--muted); }
  .current .wording { text-decoration: underline; text-decoration-color: var(--red); text-decoration-thickness: 2px; text-underline-offset: 5px; }
  .reading { margin-top: 14px; font-size: 13px; color: var(--muted); }
  .beside { position: sticky; top: calc(var(--bar) + 24px); align-self: start; min-height: 560px; padding-top: 6px; }
  .state { min-height: 42px; margin-bottom: 14px; font-size: 14px; line-height: 21px; color: var(--muted); }
  .take { min-height: 44px; margin-top: 12px; padding: 0 18px; border: 1px solid var(--ink); font-size: 15px; font-weight: 600; } .take:hover { background: var(--ink); color: var(--paper); }
  .arrive { animation: arrive 0.18s; } @keyframes arrive { from { opacity: 0; } }
  @media (max-width: 1180px) { .guided { gap: 48px; } }
  @media (max-width: 899px) { .guided { display: block; margin-top: 60px; } h2 { font-size: 30px; } .wording { font-size: 22px; line-height: 27px; } .answer b { font-size: 32px; } .choice { padding: 15px 0 14px; } .inline { padding: 4px 0 26px; } }
</style>
