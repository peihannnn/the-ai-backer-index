<script lang="ts">
  // The homepage asks one question you can edit, gives its answer, and draws the answer as a night sky of real records.
  // The pair is in the address, #/?left=<id>&right=<id>, so Back returns to it and a link can share it.
  import CompanyPicker from './CompanyPicker.svelte'
  import Prototype from './Prototype.svelte'
  import Sky from './Sky.svelte'
  import { look } from './lib/look.svelte.ts'
  import { allAddress, homeAddress, pairFrom, summarize } from './lib/summary.ts'
  import type { Atlas, EvidenceRecord, EvidenceState } from './lib/types.ts'
  interface Props { atlas: Atlas; evidence: EvidenceRecord[] | null; evidenceState: EvidenceState; onretry: () => Promise<void>; query: Record<string, string> }
  let { atlas, evidence, evidenceState, onretry, query }: Props = $props()

  const pair = $derived(pairFrom(atlas, query)), c = $derived(summarize(atlas, pair))
  // A phone's window gets taller when its address bar slides away. Counting that would move the names while you scroll.
  const room = () => ({ w: document.documentElement.clientWidth, h: innerHeight })
  let win = $state(room())
  function resized() { const now = room(); if (now.w !== win.w || now.w >= 900) win = now }
  const phone = $derived(win.w < 900), height = $derived(phone ? Math.max(1, Math.min(8, c.shared.length)) * 40 + 210 : Math.max(540, win.h - 68))
  // Where the question, the numbers and the button go: above the map, below it, or on the stars themselves.
  const place = $derived(phone ? 'phone' : look.place)
  const kept = $derived({ phone: [0, 0], a: [win.h < 800 ? 132 : 168, 34], b: [22, win.h < 800 ? 148 : 176], c: [win.h < 800 ? 96 : 124, win.h < 800 ? 66 : 84] }[place] as [number, number])
  const words = $derived(phone ? [] : [{ x0: win.w / 2 - (place === 'c' ? 230 : 480), x1: win.w / 2 + (place === 'c' ? 230 : 480), y0: 0, y1: place === 'b' ? 0 : kept[0] }, { x0: place === 'b' ? 0 : place === 'c' ? win.w / 2 - 170 : 0, x1: place === 'b' ? win.w : place === 'c' ? win.w / 2 + 170 : 420, y0: height - kept[1], y1: height }, { x0: 0, x1: 470, y0: height - 54, y1: height }, { x0: win.w - 210, x1: win.w, y0: height - 150, y1: height }])

  let pickers = $state<CompanyPicker[]>([])
  const pick = (side: number, id: string) => { location.hash = homeAddress(side ? { ...pair, right: id } : { ...pair, left: id }) }
  const say = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
  const action = $derived(!c.total ? 'Open Compare' : c.missing.length ? `View ${c.names[c.leftOnly.length ? 0 : 1]}’s ${say(c.total, 'investor')}` : `View all ${say(c.total, 'investor')}`)
</script>

<svelte:window onresize={resized} />
{#snippet word(side: number)}<button class="word" aria-haspopup="dialog" aria-label="{c.names[side]}, change company" onclick={() => pickers[side]?.show()}>{c.names[side]}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 4 6 8.5 10.5 4" /></svg></button>{/snippet}
{#snippet question()}<h1 tabindex="-1" aria-label="Who invested in both {c.names[0]} and {c.names[1]}?">Who invested in both</h1>{/snippet}
{#snippet both()}{#if c.shared.length}<p class="count"><b>{c.shared.length}</b><span>shared {c.shared.length === 1 ? 'investor' : 'investors'}<small>of {c.total} on record</small></span></p>
  {:else}<p class="count empty"><b>{c.missing.length ? 'No answer yet' : 'None on record'}</b><small>{c.missing.length ? `We have no investors on record for ${c.missing.join(' or ')}, so there is nothing to compare.` : `None of the ${c.total} investors on record backed both. A record may be missing.`}</small></p>{/if}{/snippet}
{#snippet only()}<dl>{#each [c.leftOnly, c.rightOnly] as list, k}<div><dt>{c.names[k]} only</dt><dd>{list.length}</dd></div>{/each}</dl>{/snippet}
{#snippet all()}<a class="all" href={allAddress(c)}>{action}<span aria-hidden="true">→</span></a>{/snippet}

<main class="night opening">
  {#if place !== 'c'}<div class="words {place}">
    {#if place === 'a'}<div class="asking">{@render question()} <p class="pair">{@render word(0)} <span>and</span> {@render word(1)}</p></div><div class="facts">{@render both()}{@render only()}{@render all()}</div>
    {:else if place === 'b'}{@render both()}<div class="asking">{@render question()}<p class="pair">{@render word(0)} <span>and</span> {@render word(1)}</p></div><div class="facts">{@render only()}{@render all()}</div>
    {:else}{@render question()}<p class="pair">{@render word(0)} <span>and</span> {@render word(1)}</p>{@render both()}{@render all()}{@render only()}{/if}
  </div>{/if}
  <Sky {atlas} {evidence} {evidenceState} {onretry} summary={c} {phone} {height} top={kept[0]} bottom={kept[1]} {words} labelled={place === 'c'} oncompare={(id, side) => pick(side ? 0 : 1, id)} onchange={(side) => pickers[side]?.show()}>
    <!-- Written on the sky itself, so travelling leaves them behind with the two companies. -->
    {#if place === 'c'}<div class="words c">{@render question()}{@render both()}</div><div class="words foot">{@render all()}</div>{/if}
  </Sky>
</main>
{#each [pair.right, pair.left] as other, side (side)}<CompanyPicker bind:this={pickers[side]} {atlas} {other} onpick={(id) => pick(side, id)} />{/each}
{#if import.meta.env.DEV}<Prototype />{/if}

<style>
  .night { position: relative; overflow: clip; }
  h1, .pair { font: 440 clamp(33px, 3.05vw, 46px)/1.1 Newsreader, 'Newsreader Backup', Georgia, serif; letter-spacing: -0.028em; white-space: nowrap; } .pair span { color: var(--muted); }
  .word { padding: 0; border: 0; background: none; font: inherit; letter-spacing: inherit; text-decoration: underline; text-decoration-color: var(--edge); text-decoration-thickness: 1px; text-underline-offset: 0.14em; transition: text-decoration-color 0.15s; } .word:hover { text-decoration-color: var(--gold); }
  .word svg { display: inline-block; width: 0.3em; margin-left: 0.14em; vertical-align: 0.08em; } .word path { fill: none; stroke: var(--gold); stroke-width: 1.4; }
  .count { display: flex; align-items: center; gap: 16px; font: 440 25px/1.15 Newsreader, 'Newsreader Backup', Georgia, serif; } .count b { font-weight: 420; line-height: 0.8; letter-spacing: -0.05em; font-variant-numeric: lining-nums; color: #fbe3b0; } .count span { max-width: 6em; } small { display: block; font: 14px/20px 'Libre Franklin', 'Franklin Backup', Arial, sans-serif; color: var(--muted); }
  dt { font-size: 14px; color: var(--muted); } dd { font: 460 21px/24px Newsreader, 'Newsreader Backup', Georgia, serif; font-variant-numeric: lining-nums tabular-nums; }
  .all { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 44px; padding: 0 20px; border-radius: 24px; background: var(--gold); color: #0b1020; font-size: 15px; font-weight: 600; text-decoration: none; white-space: nowrap; transition: background 0.15s; } .all:hover { background: #ffdf9f; color: #0b1020; }
  /* The words float over the universe, and let the mouse through to it. */
  .words:not(.phone) { position: absolute; z-index: 1; pointer-events: none; } .words :is(a, button) { pointer-events: auto; }
  .a { inset: 0 0 auto; display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 26px 24px 34px; background: linear-gradient(var(--paper) 30%, transparent); }
  .a .asking { display: flex; gap: 0.26em; font-size: 40px; } .a .facts { display: flex; align-items: center; gap: 30px; } .a .count { gap: 10px; font-size: 20px; } .a .count b { font-size: 46px; } .a .count span { max-width: none; } .a .count small { display: inline; margin-left: 8px; }
  .a dl { display: flex; gap: 24px; } .a dl div { display: flex; flex-direction: row-reverse; align-items: baseline; gap: 7px; }
  .b { inset: auto 0 0; display: grid; grid-template-columns: auto 1fr auto; align-items: end; gap: 44px; padding: 70px 210px 58px 32px; background: linear-gradient(transparent, var(--paper) 62%); } .b .count b { font-size: clamp(90px, 8.4vw, 124px); } .b .asking { padding-left: 40px; border-left: 1px solid var(--rule); } .b .facts { display: grid; justify-items: end; gap: 10px; } .b dl { display: flex; gap: 22px; } .b dl div { display: flex; flex-direction: row-reverse; gap: 7px; align-items: baseline; }
  .c { top: 18px; left: 50%; transform: translateX(-50%); display: grid; justify-items: center; gap: 12px; } .c h1 { font-size: 23px; letter-spacing: -0.01em; color: var(--muted); } .c h1::after { content: '?'; } .c .count { gap: 14px; font-size: 24px; } .c .count b { font-size: clamp(64px, 5.6vw, 84px); } .c .empty { justify-items: center; text-align: center; max-width: 420px; }
  .foot { bottom: 16px; left: 50%; transform: translateX(-50%); }
  .empty { display: grid; gap: 6px; } .words .empty b { font-size: 32px; line-height: 1.1; letter-spacing: -0.02em; } .a .empty { display: flex; } .b .empty { max-width: 340px; }
  @media (max-height: 799px) { .a { gap: 8px; padding-top: 16px; } .c { top: 10px; gap: 8px; } .c h1 { font-size: 20px; } .c .count { font-size: 21px; } .c .count b { font-size: 54px; } .c .count span { max-width: none; } .foot { bottom: 12px; } .b { padding-bottom: 50px; } .b .count b { font-size: 88px; } }
  @media (max-width: 1240px) { .a .facts { gap: 20px; } .b { gap: 24px; } .b .asking { padding-left: 24px; } h1, .pair { font-size: 31px; } }
  .phone { display: flex; flex-direction: column; padding: 24px 20px 0; } .phone :is(h1, .pair) { font-size: clamp(30px, 9vw, 48px); white-space: normal; } .phone .count { margin-top: 20px; } .phone .count b { font-size: 84px; } .phone .all { margin-top: 16px; } .phone dl { margin-top: 18px; border-top: 1px solid var(--rule); } .phone dl div { display: flex; justify-content: space-between; align-items: baseline; padding: 9px 0; border-bottom: 1px solid var(--rule); }
  @media (max-width: 899px) and (max-height: 700px) { .phone { padding-top: 14px; } .phone .count { margin-top: 14px; } .phone .all { margin-top: 12px; } }
</style>
