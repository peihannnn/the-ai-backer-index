<script lang="ts">
  // The company in the middle, and the companies it is tied to as names. Money runs from left to right: who paid in, the company, who it paid.
  // Everything that is not money hangs below it. A phone gets the same from top to bottom.
  // HTML sets the names, and SVG behind them draws the lines from where the names really are, so any name, size or font fits.
  import { tick, untrack } from 'svelte'
  import { tieOf } from './lib/atlas.js'
  import { arrows } from './lib/arrows.ts'
  import { claimOf, pairsOf } from './lib/explore.js'
  import { intended } from './lib/pointing.ts'
  import { shortName } from './lib/world.js'
  import ExploreStrip from './ExploreStrip.svelte'
  import Tie from './Tie.svelte'
  import { GROUPS, across, lineOf, oneWay, reachOf, roleOf, shownOf, startOf, stepOf, track, type Group, type Kind, type Pair, type Point } from './lib/ties.ts'
  import type { Atlas, EvidenceRecord, Link } from './lib/types.ts'
  interface Props {
    atlas: Atlas; evidence: EvidenceRecord[] | null; focus: string; name: string; filter: 'all' | Group; phone: boolean
    /** The companies of this view, when a question has narrowed it. */ only: Pair[] | null
    /** The tie that is lit, and whether its evidence is closed. */ link: Link | null; looking: boolean; record?: string
    /** How many more names each list was opened by, and names that were asked for. */ more: Partial<Record<Group, number>>; pins: string[]
    onmore: (group: Group, times: number, pins: string[]) => void; onselect: (link: Link) => void; onlist: (group: Group) => void; onopen: (id: string) => void; onread: () => void; onclear: () => void; onall: () => void
    folded: boolean
  }
  let { atlas, evidence, focus, name, filter, phone, only, link, looking, record, more, pins, onmore, onselect, onlist, onopen, onread, onclear, onall, folded = $bindable() }: Props = $props()

  interface Line { key: string; kind: Kind; d: string; short?: string; tip?: Point | null; angle?: number }
  let root = $state<HTMLElement>(), wide = $state(0), size = $state(60), push = $state(0), high = $state(0), over = $state<string | null>(null), at = $state<string | null>(null), where = $state.raw<Record<string, string>>({})
  let art = $state.raw<{ lines: Line[]; arcs: Line[]; stems: Line[]; w: number; h: number }>({ lines: [], arcs: [], stems: [], w: 0, h: 0 })
  const small = $derived(phone || wide < 640), alone = $derived(filter !== 'all'), snug = $derived(wide < 1100)
  const chosen = $derived(link && `${tieOf(link, focus)}/${across(link, focus)}`)
  const every = $derived(new Map((pairsOf(atlas, focus) as Pair[]).map((p) => [p.id, p])))
  const groups = $derived(GROUPS.filter((g) => !alone || g.id === filter).map((g) => {
    const all = only ?? (pairsOf(atlas, focus, g.id) as Pair[]), most = startOf(g.id, small, alone) + (more[g.id] ?? 0) * stepOf(small)
    const mine = link && tieOf(link, focus) === g.id ? across(link, focus) : null
    // A name that was asked for goes where the company is listed first.
    const some = shownOf(all, most, [mine, ...pins.filter((id) => alone || every.get(id)?.groups[0] === g.id)])
    return { ...g, all, full: most >= all.length, start: startOf(g.id, small, alone), some: some.map((p) => ({ id: p.id, key: `${g.id}/${p.id}`, name: shortName(p.company), groups: p.groups, link: p.id === mine && link ? link : p.link })) }
  }).filter((g) => g.all.length))
  const has = (id: Group) => groups.some((g) => g.id === id)
  // The mouse leads, then the keyboard, then what is chosen.
  const active = $derived(over ?? at), lead = $derived(active ?? chosen), act = $derived(lead?.split('/')[1] ?? null)
  const here = $derived(new Set(groups.flatMap((g) => g.some.map((p) => p.id))))
  const reach = $derived(act ? reachOf(atlas, act, focus, here) : null)
  // Ties between two names on the page, for the one being looked at.
  const ties = $derived(reach?.here.flatMap((n) => n.links) ?? []), kin = $derived(new Set(reach?.here.map((n) => n.company.id)))

  const pen = document.createElement('canvas').getContext('2d')!
  // The largest size at which the company's name fits its place.
  function fit(room: number) {
    const words = name.split(' ')
    for (let s = small ? 50 : 78; s > 26; s -= 2) {
      pen.font = `480 ${s}px Newsreader, 'Newsreader Backup', Georgia, serif`
      const long = (t: string) => pen.measureText(t).width; let lines = 1, line = ''
      for (const w of words) { const next = `${line} ${w}`.trim(); if (line && long(next) > room) { lines++; line = w } else line = next }
      if (Math.max(...words.map(long)) <= room && lines <= (words.length > 4 ? 4 : 2)) return s
    }
    return 26
  }
  const button = (key: string) => root?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`), first = (id: string) => root?.querySelector<HTMLElement>(`button[data-id="${CSS.escape(id)}"]`)
  function draw() {
    if (!root) return
    const o = root.getBoundingClientRect(), n = (v: number) => v.toFixed(1)
    const box = (el: Element) => { const r = el.getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, y: (r.top + r.bottom) / 2 - o.top } }
    const co = box(root.querySelector('.company span')!), mid = box(root.querySelector('.mid')!), band = root.querySelector('.band'), shelf = band ? box(band).t : co.b + 51
    const lines: Line[] = [], stems = new Map<string, { kind: Kind; start: string; end: number }>()
    // The stem that the names of one column share is drawn once. A name that is lit gets the whole way drawn.
    const stem = (g: Group, start: string, y: number) => stems.set(g + start, { kind: g === 'business' || g === 'other' ? g : 'investment', start, end: Math.max(y, stems.get(g + start)?.end ?? 0) })
    for (const g of groups) for (const p of g.some) {
      const el = button(p.key); if (!el) continue
      const r = box(el), base = { key: p.key, kind: lineOf(p.link) }, way = oneWay(p.link), inward = p.link.to === focus
      if (small && g.id === 'funded') lines.push({ ...base, d: `M26 ${n(r.y)}H15Q7 ${n(r.y)} 7 ${n(r.y + 8)}V${n(co.t - 10)}`, tip: [7, co.t - 4], angle: Math.PI / 2 })
      else if (small) {
        const start = `M7 ${n(g.id === 'backs' ? co.b + 4 : box(root.querySelector(`[data-group="${g.id}"] h2`)!).y)}`, turn = `Q7 ${n(r.y)} 15 ${n(r.y)}H${way && !inward ? 22 : 28}`; stem(g.id, start, r.y - 8)
        lines.push({ ...base, d: `${start}V${n(r.y - 8)}${turn}`, short: `M7 ${n(r.y - 9)}V${n(r.y - 8)}${turn}`, tip: !way ? null : inward ? [12, r.y] : [30, r.y], angle: inward ? Math.PI : 0 })
      } else if (g.id === 'funded') {
        const a = r.r + 10, end = co.l - 16, m = (a + mid.l) / 2
        lines.push({ ...base, d: `M${n(a)} ${n(r.y)}C${n(m + 14)} ${n(r.y)} ${n(m - 14)} ${n(co.y)} ${n(Math.min(mid.l, end - 12))} ${n(co.y)}H${n(end - 5)}`, tip: [end, co.y] })
      } else if (g.id === 'backs') {
        const a = r.l - 10, start = co.r + 16, m = (a + mid.r) / 2
        lines.push({ ...base, d: `M${n(start)} ${n(co.y)}H${n(Math.max(mid.r, start + 6))}C${n(m + 14)} ${n(co.y)} ${n(m - 14)} ${n(r.y)} ${n(a - 5)} ${n(r.y)}`, tip: [a, r.y] })
      } else {
        // Down from the company, along, then down past the names, with one branch to each.
        const X = r.l - (snug ? 40 : 46), middle = (co.l + co.r) / 2 + (alone ? 0 : g.id === 'other' ? 9 : -9), from = Math.abs(middle - X) < 14 ? X : middle, start = `M${n(from)} ${n(co.b + 8)}V${n(shelf - 14)}H${n(X)}`, end = `H${n(r.l - (way && !inward ? 14 : 9))}`; stem(g.id, start, r.y)
        lines.push({ ...base, d: `${start}V${n(r.y)}${end}`, short: `M${n(X + (g.id === 'business' ? 1 : 0))} ${n(r.y)}${end}`, tip: !way ? null : inward ? [X + 6, r.y] : [r.l - 8, r.y], angle: inward ? Math.PI : 0 })
      }
    }
    // From one name to another, along the empty margins between the columns, so that no line crosses a word.
    const port = (id: string) => {
      const el = (id === act && lead ? button(lead) : null) ?? first(id); if (!el) return null
      const r = box(el), g = el.dataset.key!.split('/')[0]
      if (small) { const note = el.parentElement!.querySelector('small'); return { x: Math.max(r.r, note ? box(note).r : 0) + 8, y: r.y, lane: o.width - 4, turn: -1 } }
      return g === 'funded' ? { x: r.r + 10, y: r.y, lane: r.r + 24, turn: 1 } : g === 'backs' ? { x: r.l - 10, y: r.y, lane: r.l - 36, turn: -1 } : { x: r.l - 9, y: r.y, lane: r.l - (snug ? 46 : 53), turn: -1 }
    }
    // Ties of one kind share a track and part at the names. Each kind has a track of its own.
    const kinds = [...new Set(ties.map(lineOf))], gap = snug ? 5 : 7, arcs: Line[] = []
    for (const l of ties) {
      const p = act && port(act), q = act && port(across(l, act)); if (!p || !q) continue
      const k = kinds.indexOf(lineOf(l)), nudge = (k - (kinds.length - 1) / 2) * 6, own = (e: typeof p) => ({ ...e, y: e.y + nudge, lane: e.lane + e.turn * k * gap }), a = own(p), b = own(q), bar = shelf - 31 + k * gap
      const straight = Math.max(a.y, b.y) < co.t - 8 || a.lane === b.lane, out = oneWay(l) && l.from === act, back = oneWay(l) && l.to === act, A = Math.sign(a.lane - a.x), B = Math.sign(b.lane - b.x)
      arcs.push({ key: l.type + l.from + l.to, kind: lineOf(l), d: track([[a.x + (back ? A * 6 : 0), a.y], [a.lane, a.y], ...(straight ? [] : [[a.lane, bar], [b.lane, bar]] as Point[]), [b.lane, b.y], [b.x + (out ? B * 6 : 0), b.y]]), tip: out ? [b.x, b.y] : back ? [a.x, a.y] : null, angle: (out ? B : A) > 0 ? Math.PI : 0 })
    }
    art = { lines, arcs, stems: [...stems].map(([key, t]) => ({ key, kind: t.kind, d: `${t.start}V${n(t.end)}` })), w: o.width, h: o.height }
  }
  async function set() {
    if (!root) return
    size = fit(root.querySelector('.mid')!.clientWidth - (small ? 26 : 60)); push = 0; await tick(); if (!root) return
    // The company sits level with the middle of the first names beside it, however far a list is opened.
    if (!small) {
      const middle = [...root.querySelectorAll('.side')].map((s) => { const r = [...s.querySelectorAll('li')].slice(0, 10); return r.length ? (r[0]!.offsetTop + r.at(-1)!.offsetTop + r.at(-1)!.offsetHeight) / 2 : 0 })
      push = Math.max(0, Math.max(0, ...middle) - root.querySelector<HTMLElement>('.company')!.offsetHeight / 2); await tick()
    }
    draw()
  }
  $effect(() => { void [groups, wide, small, name]; untrack(set) })
  $effect(() => { void [ties, lead]; tick().then(draw) })
  $effect(() => { document.fonts.ready.then(set); document.fonts.addEventListener('loadingdone', set); return () => document.fonts.removeEventListener('loadingdone', set) })
  // The width is read one frame later, so that redrawing never happens while the browser is still measuring.
  function watch(el: HTMLElement) { wide = el.clientWidth; let frame = 0; const o = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => (wide = el.clientWidth)) }); o.observe(el); return () => { o.disconnect(); cancelAnimationFrame(frame) } }

  // Which of the names it is tied to can be seen now.
  let waiting = 0
  function look() {
    waiting ||= requestAnimationFrame(() => {
      waiting = 0; const top = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0, end = innerHeight - high
      where = Object.fromEntries((root && reach?.here || []).flatMap(({ company }) => { const r = first(company.id)?.getBoundingClientRect(), y = r && r.top + r.height / 2; return y === undefined ? [] : [[company.id, y < top ? 'above' : y > end ? 'below' : 'in view']] }))
    })
  }
  $effect(() => { void [reach, high, art]; untrack(look) })
  // The strip must not cover the name it is about.
  $effect(() => { if (!looking || !high || !chosen) return; const r = untrack(() => button(chosen))?.getBoundingClientRect(); if (r && r.bottom > innerHeight - high && r.top < innerHeight) scrollBy(0, r.bottom - innerHeight + high + 12) })

  /** Opens a list a little further, or closes it again. The page stays where it is, the button keeps the focus, and the choice stays. */
  async function further(e: MouseEvent & { currentTarget: HTMLElement }, g: (typeof groups)[number]) {
    const el = e.currentTarget, y = scrollY, top = el.getBoundingClientRect().top, less = g.full
    onmore(g.id, less ? 0 : (more[g.id] ?? 0) + 1, less ? pins.filter((id) => !g.all.some((p) => p.id === id)) : pins)
    await tick(); scrollTo(0, less ? Math.max(0, scrollY + el.getBoundingClientRect().top - top) : y); el.focus({ preventScroll: true })
  }
  /** Goes to a name on the map, and puts it there first if it isn't. */
  async function take(id: string) {
    if (!here.has(id)) { if (alone && !groups[0]?.all.some((p) => p.id === id)) return onall(); onmore(groups[0]!.id, more[groups[0]!.id] ?? 0, [...pins, id]); await tick() }
    const el = first(id); if (!el) return
    // To the middle of what the strip leaves free. The strip may just have folded its list.
    await tick(); const r = el.getBoundingClientRect(), strip = root?.parentElement?.querySelector<HTMLElement>('.strip')?.offsetHeight ?? 0
    scrollBy(0, r.top + r.height / 2 - (60 + innerHeight - strip) / 2); el.focus({ preventScroll: true })
  }
</script>

<svelte:window onresize={draw} onscroll={look} />
{#snippet names(ids: Group[])}{#each groups.filter((g) => ids.includes(g.id)) as g (g.id)}{@const money = g.id === 'funded' || g.id === 'backs'}{@const next = Math.min(stepOf(small), g.all.length - g.some.length)}
  <section data-group={g.id} class={[money ? 'side' : 'below', g.id]} aria-labelledby="group-{g.id}">
    <h2 id="group-{g.id}"><b>{g.all.length}</b> {g.name}</h2>
    <!-- Safari stops calling it a list once the bullets are hidden, so the role is said out loud. -->
    <!-- svelte-ignore a11y_no_redundant_roles -->
    <ul role="list">{#each g.some as p (p.id)}
      <li><button data-node data-id={p.id} data-key={p.key} class={[p.key === chosen && 'lit', active === p.key && 'near', active && p.id !== act && !kin.has(p.id) && 'away', kin.has(p.id) && 'kin', p.id === act && p.key !== lead && 'twin']} aria-pressed={p.key === chosen} aria-label="{claimOf(atlas, p.link)}. Choose this relationship."
        onpointermove={(e) => { if (intended(e)) over = p.key }} onpointerleave={() => (over = null)} onfocus={(e) => { if (e.currentTarget.matches(':focus-visible')) { at = p.key; over = null } }} onblur={() => (at = null)} onclick={() => onselect(p.link)}>{p.name}</button>{#if !money}<small>{roleOf(p.link, focus, name, p.groups)}</small>{/if}</li>{/each}</ul>
    {#if g.all.length > g.start}<div class="further"><span class="amount">{g.some.length} of {g.all.length} shown</span><button data-node aria-label="{g.full ? 'Show fewer' : `Show ${next} more`} {g.more}" onclick={(e) => further(e, g)}>{g.full ? 'Show fewer' : `Show ${next} more`}</button><button data-node aria-label="List all {g.all.length} {g.more}" onclick={() => onlist(g.id)}>List all {g.all.length}</button></div>{/if}
  </section>{/each}{/snippet}

<div class={['field', small && 'slim', alone && 'alone', has('backs') && 'out', has('funded') && 'in', snug && 'snug']} style:--strip="{high}px" bind:this={root} {@attach arrows} {@attach watch}>
  <svg width={art.w} height={art.h} aria-hidden="true">
    {#each art.stems as l (l.key)}<Tie {...l} faded={!!lead} />{/each}
    {#each art.lines.filter((l) => l.key !== chosen && l.key !== active) as l (l.key)}<Tie {...l} d={l.short ?? l.d} faded={!!lead} />{/each}
    {#each art.arcs as l (l.key)}<Tie {...l} level={active ? 'ink' : 'quiet'} />{/each}
    {#each art.lines.filter((l) => l.key === active && l.key !== chosen) as l (l.key)}<Tie {...l} level="near" />{/each}
    {#each art.lines.filter((l) => l.key === chosen) as l (l.key)}<Tie {...l} level="lit" />{/each}
  </svg>
  {@render names(['funded'])}
  <div class="mid" style:padding-top="{push}px"><p class="company" style:font-size="{size}px"><span>{name}</span></p>
    {#if !small && (has('business') || has('other'))}<div class="band">{@render names(['business', 'other'])}</div>{/if}</div>
  {@render names(['backs'])}
  {#if small}{@render names(['business', 'other'])}{/if}
</div>
{#if !phone || looking}<ExploreStrip {atlas} {evidence} {focus} {name} {phone} link={looking ? link : null} {record} {act} {reach} {where} fixed={!!act && !!link && act === across(link, focus)} bind:folded bind:high {onread} {onclear} {onopen} ontake={take} />{/if}

<style>
  .field { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); column-gap: clamp(60px, 8vw, 130px); width: 100%; max-width: 1360px; margin: auto; padding: 18px 0 16px; }
  .in:not(.slim) { grid-template-columns: auto minmax(0, 1fr); } .out:not(.slim) { grid-template-columns: minmax(0, 1fr) auto; } .in.out:not(.slim) { grid-template-columns: auto minmax(0, 1fr) auto; }
  /* With nothing on one side, the page is centred on what there is. */
  .in:not(.out, .slim), .out:not(.in, .slim) { max-width: 1080px; }
  svg { position: absolute; inset: 0; overflow: visible; pointer-events: none; }
  h2 { font: 500 14px/18px 'Libre Franklin', 'Franklin Backup', Arial, sans-serif; letter-spacing: 0; color: var(--muted); } h2 b { display: block; font: 460 30px/32px Newsreader, 'Newsreader Backup', Georgia, serif; color: var(--ink); }
  .funded { text-align: right; } ul { margin-top: 10px; } li { line-height: 0; } li:has(small) { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 9px; min-height: 30px; }
  li button { position: relative; z-index: 1; padding: 0 2px; border: 0; background: none; font: 440 19px/29px Newsreader, 'Newsreader Backup', Georgia, serif; text-align: inherit; transition: color 0.15s; } li button::after { content: ''; position: absolute; inset: 0 -8px; }
  /* Names come and go above and below: the page must not follow them, and the keyboard must not end under the strip. */
  .field, li button { overflow-anchor: none; } button { scroll-margin: calc(var(--bar) + 16px) 0 calc(var(--strip) + 16px); }
  small { font: 400 14px/20px 'Libre Franklin', 'Franklin Backup', Arial, sans-serif; color: var(--muted); }
  .away { color: var(--muted); } .near, .kin { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 5px; } .twin { text-decoration: underline dotted; text-underline-offset: 5px; } .lit { color: var(--red); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; }
  .further { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 18px; } .funded .further { display: grid; grid-template-columns: auto auto; justify-content: end; } .further button { min-height: 34px; padding: 0; border: 0; background: none; font-size: 15px; font-weight: 600; white-space: nowrap; } .further button:hover { text-decoration: underline; text-underline-offset: 4px; }
  .amount { font-size: 14px; line-height: 34px; color: var(--muted); } .funded .amount, .slim .amount { grid-column: 1 / -1; width: 100%; margin-bottom: -6px; line-height: 28px; }
  .mid { min-width: 0; text-align: center; } .company { font-family: Newsreader, 'Newsreader Backup', Georgia, serif; font-weight: 480; line-height: 0.98; letter-spacing: -0.025em; text-wrap: balance; } .company span { display: inline-block; padding: 0 2px 6px; }
  .band { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 0 30px; margin-top: 64px; text-align: left; } .below { padding-left: 46px; } .below h2 { margin-left: -28px; }
  .alone .band { grid-template-columns: 1fr; max-width: 900px; margin-inline: auto; } .alone .below ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); column-gap: 60px; }
  .snug { column-gap: 58px; } .snug .band { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0 14px; margin-top: 52px; } .snug.alone .band { grid-template-columns: 1fr; } .snug .below { padding-left: 40px; }
  .slim { padding: 14px 0 20px; } .slim .side, .slim .below { padding-left: 30px; text-align: left; } .slim .below { margin-top: 26px; } .slim .below h2 { margin-left: 0; } .slim.alone .below ul { display: block; }
  .slim h2 b { display: inline; margin-right: 4px; font-size: 24px; } .slim ul { margin-top: 2px; } .slim li { min-height: 44px; padding-right: 24px; } .slim li button { min-height: 44px; margin-left: 4px; } .slim .further { justify-content: start; margin-left: 6px; } .slim .further button { min-height: 44px; }
  .slim .mid { text-align: left; } .slim .company { margin: 28px 0 16px; } .slim:not(.in) .company { margin-top: 0; }
</style>
