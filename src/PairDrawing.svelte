<script lang="ts">
  // Two company names, and the drawing that hangs from them. Large, it is the second line of the homepage's headline, and its names
  // are buttons that change the company. Without `onchange` it is a small preview, with plain names and a quieter link.
  // Pointing shows an investor for a moment, choosing one keeps it. Investors are buttons, the outer lines are two sliders.
  import { measure } from './lib/measure.svelte.ts'
  import { intended, keyboardIn } from './lib/pointing.ts'
  import { TICK, layoutSpread } from './lib/spread.ts'
  import { allAddress, compareAddress, type Backer, type Summary } from './lib/summary.ts'
  // most: how many shared investors to name. big: the largest the company names may be. row: the height of one name.
  interface Props { summary: Summary; most: number; big: number; row: number; onchange?: (side: number) => void }
  let { summary: c, most, big, row, onchange }: Props = $props()

  let width = $state(0), over = $state<string | null>(null), picked = $state<string | null>(null)
  const small = $derived(!onchange), stacked = $derived(width < (small ? 440 : 640))
  const SERIF = "Newsreader, 'Newsreader Backup', Georgia, serif", CHEVRON = $derived(small ? 0 : 0.38), MARK = $derived(small ? 0 : 0.42)
  // Widths for text one pixel high. The company names are set a little tighter than the font's own spacing.
  const unit = (text: string) => (measure(text, `460 100px ${SERIF}`) / 100) * 0.985
  const units = $derived([unit(c.names[0]) + CHEVRON, unit(c.names[1]) + CHEVRON + MARK] as const)
  const size = $derived.by(() => { const [l, r] = units, and = unit('and'); return Math.max(18, stacked ? Math.min(big, width / (l + 0.3 + and), (width - 34) / r) : Math.min(big, width / (l + r + and + 0.9))) })
  const named = $derived(c.shared.slice(0, most)), text = $derived(small ? 16 : stacked ? 18 : 21)
  const top = $derived(c.shared.length ? (stacked ? 102 : small ? 94 : 116) : stacked ? 178 : small ? 120 : 150), rise = $derived(stacked ? size * 1.02 : 0)
  const plan = $derived(layoutSpread({ width, words: [units[0] * size, units[1] * size], slack: (width - (units[0] + units[1] + unit('and') + 0.1) * size) / 2, counts: [c.leftOnly.length, c.rightOnly.length], names: named.map((x) => measure(x.name, `460 ${text}px ${SERIF}`)), row, top, least: small ? 264 : 286, stacked, rise }))
  // Each investor together with its place in the drawing.
  const names = $derived(plan.shared.map((s, i) => ({ ...s, ...named[i]! })))
  const sides = $derived(plan.sides.map((s, k) => { const list = k ? c.rightOnly : c.leftOnly; return { ...s, list, company: c.names[k]!, ticks: s.ticks.map((t, i) => ({ ...t, id: list[i]!.id })) } }))

  const say = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
  // The one thing to do next, in words that fit the pair.
  const action = $derived(!c.total ? 'Open Compare' : c.missing.length ? `View ${c.names[c.leftOnly.length ? 0 : 1]}’s ${say(c.total, 'investor')}` : `View all ${say(c.total, 'investor')}`)
  // On a phone a long company name wraps under its lines, and the button has to stay clear of it.
  const lines = $derived(Math.max(...sides.map(({ list, company }) => Math.ceil((measure(`${list.length || 'None on record'} for ${company} only`, "400 14px 'Libre Franklin', 'Franklin Backup', Arial, sans-serif") * 1.18) / Math.max(1, width / 2 - 14)))))
  const below = $derived(stacked ? (c.leftOnly.length + c.rightOnly.length ? 62 + 20 * lines : 12) : 52)

  const find = (id: string | null) => [...c.shared, ...c.leftOnly, ...c.rightOnly].find((x) => x.id === id)
  // Another pair lets go of an investor that isn't in it.
  const held = $derived(find(picked)?.id ?? null), active = $derived(find(over)?.id ?? held), now = $derived(find(active))
  const said = ({ records: [l, r] }: Backer) => (l && r ? `${say(l, 'record')} for ${c.names[0]}, ${r} for ${c.names[1]}.` : `${say(l || r, 'record')}, for ${c.names[l ? 0 : 1]} only.`)
  const look = (id: string) => ({ over: over === id, picked: held === id })
  // A key puts the chosen investor back in charge. While the keyboard is on the link to its evidence, pointing can't take that link away.
  let line = $state<HTMLElement>()
  const point = (e: PointerEvent, id: string) => { if (over !== id && intended(e) && !keyboardIn(line)) over = id }
  const hold = (id: string | null) => { over = null; picked = id }
  function near(e: PointerEvent & { currentTarget: HTMLElement }, list: Backer[]) {
    const b = e.currentTarget.getBoundingClientRect(), last = list.length - 1
    return list[Math.max(0, Math.min(last, Math.round(((e.clientX - b.left - TICK / 2) / Math.max(1, b.width - TICK)) * last)))]!.id
  }
</script>

<svelte:window onkeydown={() => (over = null)} />
{#snippet word(side: number)}{#if onchange}<button class="word" aria-haspopup="dialog" aria-label="{c.names[side]}, change company" onclick={() => onchange(side)}>{c.names[side]}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 4 6 8.5 10.5 4" /></svg></button>{:else}<span>{c.names[side]}</span>{/if}{/snippet}

<div class={['spread', small && 'mini', stacked && 'stacked']} bind:clientWidth={width}>
  <div class="words" style:font-size="{size}px">{@render word(0)}{#if stacked}<span class="and">{" "}and</span><br />{:else}<span class="and" style:left="{plan.mid}px">and</span>{/if}<span class="last">{@render word(1)}{#if !small}?{/if}</span></div>
  {#if width}
    <div class="drawing" style:height="{plan.foot + below}px">
      <svg width={width} height={plan.foot} aria-hidden="true">
        {#each sides as s, k (k)}{#each s.ticks as t (t.id)}{#if t.d}<path class={['thin', active && 'faded', look(t.id)]} d={t.d} />{/if}{/each}{/each}
        {#each names as x (x.id)}<path class={['line', active && 'faded', look(x.id)]} d={x.left} /><path class={['line', active && 'faded', look(x.id)]} d={x.right} />{/each}
        {#if c.shared.length || (c.leftOnly.length && !stacked)}<path class="tip" d="M{plan.xl - 5 - (c.shared.length ? 0 : 14)} {14 - rise}l5 -9 5 9z" />{/if}{#if c.shared.length || (c.rightOnly.length && !stacked)}<path class="tip" d="M{plan.xr - 5 + (c.shared.length ? 0 : 14)} 14l5 -9 5 9z" />{/if}
      </svg>
      <div class="middle" style:left="{plan.mid}px" style:max-width="{Math.max(150, plan.xr - plan.xl - 36)}px">
        {#if c.shared.length}<p class="count"><b>{c.shared.length}</b><span>of {c.total} on record backed both</span><span class="part">{named.length < c.shared.length ? `${named.length} of the ${c.shared.length} are named below` : named.length > 1 ? `All ${named.length} are named below` : 'Named below'}</span></p>
        {:else}<p class="count empty"><b>{c.missing.length ? 'No answer yet' : 'None on record'}</b><span>{c.missing.length ? `We have no investors on record for ${c.missing.join(' or ')}, so there is nothing to compare.` : `None of the ${c.total} investors on record backed both. A record may be missing.`}</span></p>{/if}
      </div>
      <!-- svelte-ignore a11y_no_redundant_roles -->
      <ul role="list" aria-label="Investors on record for both {c.names[0]} and {c.names[1]}">{#each names as x (x.id)}<li><button class={['name', look(x.id)]} style:left="{plan.mid}px" style:top="{x.y}px" style:font-size="{text}px" aria-pressed={held === x.id} onclick={() => hold(held === x.id ? null : x.id)} onpointermove={(e) => point(e, x.id)} onpointerleave={() => (over = null)}>{x.name}</button></li>{/each}</ul>
      {#each sides as { list, company, w, x0, ticks }, k (k)}{@const at = Math.max(0, list.findIndex((x) => x.id === held))}
        <div class={['only', k && 'right']} style:top="{plan.foot + (stacked ? 18 : 0)}px" style:width={stacked ? `${width / 2 - 14}px` : 'max-content'} style:min-width="{w}px">
          {#if list.length}
            <span class="ticks" style:width="{w}px" aria-hidden="true">{#each ticks as t (t.id)}<i class={[look(t.id)]} style:left="{t.x - x0}px"></i>{/each}</span>
            <!-- A real slider: mouse, touch and arrow keys all walk through the investors without one tab stop each. -->
            <input type="range" min="0" max={list.length - 1} value={at} style:width="{w}px" aria-label="Investors on record for {company} only" aria-valuetext="{list[at]!.name}, {at + 1} of {list.length}" oninput={(e) => hold(list[+e.currentTarget.value]!.id)} onclick={(e) => hold(list[+e.currentTarget.value]!.id)} onpointermove={(e) => { if (!e.buttons) point(e, near(e, list)) }} onpointerleave={() => (over = null)} />
          {/if}
          <p>{#if list.length}{list.length} {stacked || small ? '' : 'on record '}for {company} only{:else}None on record for {company}{c.missing.includes(company) ? '' : ' only'}{/if}</p>
        </div>{/each}
    </div>
    <div class="foot">
      <a class="all" href={allAddress(c)}>{action}<span aria-hidden="true">{' '}→</span></a>
      <div class="notes">
        {#if c.total}<p class="legend">{c.shared.length ? `Each name backed both companies. ${c.total > c.shared.length ? 'Each outer line is one investor on record for only one of them.' : ''}` : `Each line is one investor on record for ${c.missing.length ? 'one company' : 'only one of them'}.`}</p>
        <p class="said" bind:this={line}>{#if now}<b class={[held === active && 'picked']}>{now.name}</b>: {said(now)} {#if held === active}<a href={compareAddress(c, now.id)}>Read the evidence</a>{/if}{:else}Choose a {c.shared.length ? 'name or a line' : 'line'} to see its records.{/if}</p>{/if}
      </div>
      <p class="sr" role="status">{now && now.id === held ? `${now.name}. ${said(now)}` : ''}</p>
    </div>
  {/if}
</div>

<style>
  button { padding: 0; border: 0; background: none; letter-spacing: inherit; text-align: inherit; }
  a { text-decoration-thickness: 1px; text-underline-offset: 4px; } a:hover { text-decoration-thickness: 2px; }
  .word { position: relative; line-height: inherit; white-space: nowrap; text-decoration: underline; text-decoration-color: var(--rule); text-decoration-thickness: 0.035em; text-underline-offset: 0.11em; transition: text-decoration-color 0.15s; } .word:hover { text-decoration-color: var(--ink); }
  .word svg { position: static; display: inline-block; width: 0.24em; height: 0.24em; margin-left: 0.13em; vertical-align: 0.12em; } .word path { fill: none; stroke: currentColor; stroke-width: 1.3; }
  .words { position: relative; font-family: Newsreader, 'Newsreader Backup', Georgia, serif; font-weight: 460; line-height: 1.02; letter-spacing: -0.015em; white-space: nowrap; }
  .last { position: absolute; right: 0; }
  .stacked .last { position: static; display: block; text-align: right; }
  .words:not(:has(br)) .and { position: absolute; transform: translateX(-50%); }
  .and { color: var(--muted); }
  .drawing { position: relative; }
  .drawing > svg { position: absolute; overflow: visible; }
  .line, .thin { fill: none; stroke: var(--ink); stroke-width: 1.15; opacity: 0.7; transition: opacity 0.15s; }
  .thin { stroke-width: 0.8; opacity: 0.34; }
  .faded { opacity: 0.13; }
  .over { opacity: 1; stroke-width: 2; } path.picked { opacity: 1; stroke: var(--red); stroke-width: 2.2; }
  .tip { fill: var(--ink); }
  .middle { position: absolute; width: min(330px, 62%); transform: translateX(-50%); text-align: center; }
  .count b { display: block; font: 460 56px/54px Newsreader, 'Newsreader Backup', Georgia, serif; font-variant-numeric: lining-nums; } .count span { display: block; font-size: 14px; line-height: 20px; color: var(--muted); }
  .count { padding-top: 10px; }
  .count.empty { padding-top: 26px; } .empty b { margin-bottom: 8px; font-size: 32px; line-height: 36px; }
  .stacked .count:not(.empty) b { font-size: 48px; line-height: 46px; } .stacked .empty b { font-size: 28px; line-height: 32px; } .stacked .count { padding-top: 6px; }
  .mini .count b { font-size: 36px; line-height: 38px; } .mini .count { padding-top: 8px; }
  .stacked .middle { width: 74%; }
  .name { position: absolute; transform: translate(-50%, -50%); font-family: Newsreader, 'Newsreader Backup', Georgia, serif; font-weight: 460; line-height: 30px; white-space: nowrap; transition: color 0.15s; }
  .mini .name { line-height: 26px; } .stacked .name { line-height: 40px; }
  .name::after { content: ''; position: absolute; inset: 0 -12px; }
  .name.over { opacity: 1; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 5px; }
  .name.picked, .said .picked { color: var(--red); } .name.picked { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; }
  .only { position: absolute; left: 0; } .only.right { left: auto; right: 0; text-align: right; }
  .ticks { position: absolute; top: 0; left: 0; height: 18px; } .right .ticks { left: auto; right: 0; }
  .ticks i { position: absolute; top: 0; width: 1px; height: 11px; background: var(--ink); transform: translateX(-50%); } .ticks i.over { width: 2px; height: 18px; } .ticks i.picked { width: 3px; height: 18px; background: var(--red); }
  .stacked .ticks i { height: 18px; } .stacked .ticks i.over, .stacked .ticks i.picked { top: -5px; height: 28px; }
  input { position: absolute; top: -14px; left: 0; height: 44px; margin: 0; appearance: none; background: none; cursor: pointer; } .right input { left: auto; right: 0; }
  input::-webkit-slider-thumb { appearance: none; width: 4px; height: 44px; background: none; } input::-moz-range-thumb { width: 4px; height: 44px; border: 0; background: none; }
  .only p { padding-top: 20px; font-size: 14px; line-height: 20px; color: var(--muted); white-space: nowrap; }
  .stacked .only p { padding-top: 24px; white-space: normal; }
  .part { color: var(--ink) !important; font-weight: 600; }
  .foot { display: flex; flex-direction: row-reverse; justify-content: space-between; align-items: center; gap: 10px 32px; padding-top: 12px; border-top: 1px solid var(--ink); }
  .all { flex: none; display: grid; grid-auto-flow: column; place-content: center; gap: 0.3em; min-height: 52px; padding: 0 26px; background: var(--ink); color: var(--paper); font-size: 17px; font-weight: 600; text-decoration: none; white-space: nowrap; transition: background 0.15s; } .all:hover { background: var(--red); }
  .notes { font-size: 14px; line-height: 21px; } .legend { color: var(--muted); } .said { min-height: 24px; font-size: 15px; line-height: 24px; } .said b { font: 500 18px/22px Newsreader, 'Newsreader Backup', Georgia, serif; } .said a { font-weight: 600; }
  .stacked .foot { flex-direction: column; align-items: stretch; padding-top: 0; border: 0; gap: 14px; } .stacked .said { min-height: 48px; } .stacked .said a { display: inline-block; padding: 6px 0; }
  /* The page keeps one main button. */
  .mini .foot { flex-direction: column; align-items: stretch; gap: 4px; padding-top: 10px; border-top: 1px solid var(--ink); } .mini .all { place-content: center start; min-height: 32px; padding: 0; background: none; color: var(--ink); font-size: 15px; text-decoration: underline; } .mini .all:hover { text-decoration-thickness: 2px; } .mini.stacked .all { min-height: 44px; } .mini .said { min-height: 48px; }
</style>
