<script lang="ts">
  // The homepage's universe. Two companies in the middle, everyone who backed both between them, and every other company around them,
  // far past the edges of the window. Pushing the mouse to an edge, dragging or scrolling travels there.
  // Pointing at an investor shows where all its money went. Pointing at a company shows which of these investors backed it too.
  // Choosing either opens a card about it.
  import { untrack, type Snippet } from 'svelte'
  import CompanyCard from './CompanyCard.svelte'
  import StarCard from './StarCard.svelte'
  import { measure } from './lib/measure.svelte.ts'
  import { intended, keyboardIn } from './lib/pointing.ts'
  import { investorsOf } from './lib/compare.ts'
  import { arc, layoutSky, placeCard, thread, type Box, type Point } from './lib/sky.ts'
  import type { Backer, Summary } from './lib/summary.ts'
  import { shortName } from './lib/world.js'
  import type { Atlas, EvidenceRecord, EvidenceState } from './lib/types.ts'
  interface Props { atlas: Atlas; evidence: EvidenceRecord[] | null; evidenceState: EvidenceState; onretry: () => Promise<void>; summary: Summary; phone: boolean; height: number; /** Room for words above and below the map, and where they are. */ top: number; bottom: number; words: Box[]; /** Put the question and the numbers on the stars themselves. */ labelled: boolean; oncompare: (id: string, side: number) => void; onchange: (side: number) => void; /** Words written on the sky. */ children?: Snippet }
  let { atlas, evidence, evidenceState, onretry, summary: c, phone, height, top, bottom, words, labelled, oncompare, onchange, children }: Props = $props()

  let width = $state(document.documentElement.clientWidth), over = $state<string | null>(null), picked = $state<string | null>(null), rival = $state<string | null>(null), visited = $state<string | null>(null)
  const SERIF = "Newsreader, 'Newsreader Backup', Georgia, serif"
  const row = $derived(phone ? 40 : Math.max(23, Math.min(36, (height - top - bottom - 20) / Math.max(1, c.shared.length)))), text = $derived(phone ? 17 : row < 26 ? 15 : row < 30 ? 16 : 18), title = $derived(phone ? 20 : labelled ? 40 : 32)
  const named = $derived(c.shared.slice(0, phone ? 8 : Math.floor((height - top - bottom - 10) / 23)))
  const investments = $derived(atlas.links.filter((l) => l.type === 'investment'))
  const backs = $derived.by(() => { const m = new Map<string, Set<string>>(); for (const l of investments) m.set(l.from, (m.get(l.from) ?? new Set()).add(l.to)); return m })
  const pairBackers = $derived([c.left, c.right].map((id) => new Set(investorsOf(id, investments))))
  const others = $derived(atlas.companies.filter((x) => x.id !== c.left && x.id !== c.right).map((x) => { const backers = new Set(investorsOf(x.id, investments)); return { id: x.id, name: shortName(x), backers, common: pairBackers.map((b) => [...backers].filter((id) => b.has(id)).length) as [number, number] } })
    .filter((x) => x.backers.size).sort((a, b) => b.common[0] + b.common[1] - a.common[0] - a.common[1] || b.backers.size - a.backers.size || a.name.localeCompare(b.name, 'en')))
  const beyond = $derived(phone ? { x: 0, y: 0 } : { x: Math.round(Math.max(700, width * 0.62)), y: Math.round(Math.max(420, height * 0.62)) })
  const plan = $derived(layoutSky({
    width: Math.max(width, 300), height, phone, labelled, beyond, top, bottom, words, row,
    names: named.map((x) => measure(x.name, `460 ${text}px ${SERIF}`)), only: [c.leftOnly.length, c.rightOnly.length],
    titles: [measure(c.names[0], `460 ${title}px ${SERIF}`) + (phone ? 0 : 22), measure(c.names[1], `460 ${title}px ${SERIF}`) + (phone ? 0 : 22)],
    others: others.map((o) => ({ investors: o.backers.size, label: measure(o.name, `460 15px ${SERIF}`) })), singles: atlas.companies.length - others.length,
  }))
  // Kept in the order of the data. Following the layout would restart a line's drawing whenever the web fonts arrive.
  const shared = $derived(plan.shared.map((s) => ({ ...s, ...named[s.index]! })).sort((a, b) => a.index - b.index))
  const alone = $derived(plan.fans.flatMap((f, k) => f.map((p, i) => ({ ...p, side: k, end: plan.ends[k]!, ...(k ? c.rightOnly : c.leftOnly)[i]! }))))
  const around = $derived(plan.clusters.map((o) => ({ ...o, ...others[o.index]! })))
  const size = (id: string) => 2.8 + Math.sqrt(backs.get(id)?.size ?? 1) * 0.72
  /** A star with four points. */
  const flare = (r: number) => { const w = r * 0.05, to = (x: number, y: number, ex: number, ey: number) => `C${x} ${y} ${x} ${y} ${ex} ${ey}`; return `M0 ${-r}${to(w, -w, r, 0)}${to(w, w, 0, r)}${to(-w, w, -r, 0)}${to(-w, -w, 0, -r)}Z` }
  // Around each company, one mark for each of its investors on record. The gold ones backed both.
  const rings = $derived([c.leftOnly, c.rightOnly].map((only) => { const n = c.shared.length + only.length; return Array.from({ length: n }, (_, i) => ({ turn: (i * 360) / n, both: i < c.shared.length })) }))

  const find = (id: string | null) => [...c.shared, ...c.leftOnly, ...c.rightOnly].find((x) => x.id === id)
  const held = $derived(find(picked)?.id ?? null), active = $derived(find(over)?.id ?? held), now = $derived(find(active)), kept = $derived(find(held)), company = $derived(around.find((x) => x.id === (rival ?? (over ? null : visited)))), visiting = $derived(around.find((x) => x.id === visited))
  // What lights up. An investor reaches out to every other company it backed; a company reaches back to the investors it shares.
  const reach = $derived.by((): { stars: Set<string>; companies: Set<string>; beams: [Point, Point][] } => {
    if (company) {
      const met = [...shared, ...alone].filter((x) => company.backers.has(x.id))
      return { stars: new Set(met.map((x) => x.id)), companies: new Set([company.id]), beams: met.map((x) => [x, company]) }
    }
    const from = [...shared, ...alone].find((x) => x.id === active), to = from ? around.filter((o) => o.backers.has(from.id)) : []
    return { stars: new Set(active ? [active] : []), companies: new Set(to.map((o) => o.id)), beams: to.map((o) => [from!, o]) }
  })
  const lit = $derived(!!active || !!company)
  const also = (id: string) => [...(backs.get(id) ?? [])].filter((to) => to !== c.left && to !== c.right)
  /** The best known first: those with the most investors on record. */
  const alsoNames = $derived(kept ? also(kept.id).map((id) => ({ name: shortName(atlas.byId.get(id)!), n: investorsOf(id, investments).length })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'en')).map((x) => x.name) : [])
  const met = $derived(company ? [...c.shared, ...c.leftOnly, ...c.rightOnly].filter((x) => company.backers.has(x.id)).length : 0)
  const known = (ids: Set<string>) => [...ids].sort((a, b) => (backs.get(b)?.size ?? 0) - (backs.get(a)?.size ?? 0) || a.localeCompare(b)).map((id) => shortName(atlas.byId.get(id)!))

  // A few at a time. More than this is noise to the eye and work for the laptop.
  const some = <T,>(list: T[], most: number) => list.filter((_, i) => i % Math.max(1, Math.ceil(list.length / most)) === 0)
  const moving = $derived(lit ? shared.filter((s) => reach.stars.has(s.id)).slice(0, 6) : some(shared, 5)), glints = $derived([...some(shared.slice(1), 5), ...some(alone, 4)])
  // Nothing moves while the map is out of sight.
  let seen = $state(true)
  $effect(() => { if (!box) return; const watch = new IntersectionObserver(([e]) => (seen = e!.isIntersecting)); watch.observe(box); return () => watch.disconnect() })

  const CARD = 312
  let cardHeight = $state(300)
  const spot = $derived.by(() => {
    if (phone || (!held && !visiting)) return null
    // The window onto the universe, wherever it was when the card was opened.
    const card = { width: CARD, height: cardHeight }, room = { x0: 16 - from.x, y0: 12 - from.y, x1: width - 16 - from.x, y1: height - 16 - from.y }
    if (visiting) return placeCard({ x0: visiting.x - 34, x1: visiting.x + 34, y0: visiting.y - 20, y1: visiting.labelY + 12 }, card, room, visiting.x + from.x < width / 2 ? 'right' : 'left')
    const s = shared.find((x) => x.id === held)
    if (s) return placeCard({ x0: s.x, x1: s.to, y0: s.y - 10, y1: s.y + 10 }, card, room, s.y < plan.ends[1].y ? 'right' : 'left')
    const a = alone.find((x) => x.id === held)
    return a ? placeCard({ x0: a.x - 6, x1: a.x + 6, y0: a.y - 6, y1: a.y + 6 }, card, room, a.side ? 'left' : 'right') : null
  })

  // Where the window is over the universe. The numbers are set on the element itself: travelling redraws nothing, it only slides.
  let world = $state<HTMLElement>(), far = $state<SVGSVGElement>(), frame = $state<HTMLElement>(), away = $state(false), dragging = $state(false), from = $state.raw({ x: 0, y: 0 })
  const cam = { x: 0, y: 0, tx: 0, ty: 0 }, push = { x: 0, y: 0 }
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  let running = 0
  const within = (v: number, most: number) => Math.max(-most, Math.min(most, v))
  function travel(x: number, y: number) { cam.tx = within(x, beyond.x); cam.ty = within(y, beyond.y); if (!running) running = requestAnimationFrame(step) }
  function step() {
    cam.tx = within(cam.tx + push.x, beyond.x); cam.ty = within(cam.ty + push.y, beyond.y)
    const ease = calm.matches || dragging ? 1 : 0.13
    cam.x += (cam.tx - cam.x) * ease; cam.y += (cam.ty - cam.y) * ease
    const still = !push.x && !push.y && Math.abs(cam.tx - cam.x) < 0.3 && Math.abs(cam.ty - cam.y) < 0.3
    if (still) { cam.x = cam.tx; cam.y = cam.ty }
    if (world) world.style.transform = `translate3d(${cam.x}px, ${cam.y}px, 0)`
    if (far) far.style.transform = `translate3d(${cam.x * 0.45}px, ${cam.y * 0.45}px, 0)`
    if (frame) frame.style.transform = `translate(${(-cam.x / (width + 2 * beyond.x)) * 100 * (MAP / 100)}px, ${(-cam.y / (width + 2 * beyond.x)) * MAP}px)`
    away = Math.hypot(cam.x, cam.y) > 90
    running = still ? 0 : requestAnimationFrame(step)
  }
  $effect(() => () => cancelAnimationFrame(running))
  const goHome = () => { push.x = push.y = 0; travel(0, 0) }
  /** How hard the mouse pushes: nothing in the middle, more towards an edge. */
  const pull = (at: number, size: number) => { const n = (at / size) * 2 - 1, over = (Math.abs(n) - 0.74) / 0.26; return over > 0 ? -Math.sign(n) * over ** 1.4 * 11 : 0 }
  let grip: { x: number; y: number; cx: number; cy: number } | null = null, moved = false, rest = { x: -1, y: -1 }
  const idle = (e: Event) => !(e.target as Element).closest('button, a, input, .spot, .holder, .atlas-map')
  function grab(e: PointerEvent) { if (phone || e.button || !idle(e)) return; grip = { x: e.clientX, y: e.clientY, cx: cam.tx, cy: cam.ty }; moved = false; push.x = push.y = 0 }
  function letGo() { if (grip && !moved) { picked = visited = null } grip = null; dragging = false }
  function leave() { push.x = push.y = 0; rest = { x: -1, y: -1 } }
  // Scrolling moves over the universe too. The page itself has nothing to scroll.
  $effect(() => {
    const el = box
    if (!el || phone) return
    const wheel = (e: WheelEvent) => { if (e.ctrlKey || (e.target as Element).closest('.holder')) return; e.preventDefault(); const k = e.deltaMode ? 24 : 1; travel(cam.tx - e.deltaX * k, cam.ty - e.deltaY * k) }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  })
  const MAP = 150

  const say = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
  const said = ({ records: [l, r] }: Backer) => (l && r ? `${say(l, 'record')} for ${c.names[0]}, ${r} for ${c.names[1]}.` : `${say(l || r, 'record')}, for ${c.names[l ? 0 : 1]} only.`)
  let box = $state<HTMLElement>(), line = $state<HTMLElement>()
  const point = (e: PointerEvent, id: string) => { if (over !== id && intended(e) && !keyboardIn(line)) over = id }
  const settle = () => { from = { x: cam.tx, y: cam.ty }; push.x = push.y = 0 }
  const hold = (id: string) => { settle(); over = null; visited = null; picked = held === id ? null : id }
  const visit = (id: string) => { settle(); over = rival = null; picked = null; visited = visited === id ? null : id }
  function compare(side: number) { const id = visited!; visited = null; oncompare(id, side) }
  function close() { const id = held; picked = visited = null; if (id && line?.contains(document.activeElement)) box?.querySelector<HTMLElement>(`[data-star="${id}"]`)?.focus() }
  // The light that follows the mouse, and the small stars that drift against it. Set on the element itself, so nothing else is redrawn.
  function drift(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || !box || phone) return
    const b = box.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top
    box.style.setProperty('--mx', `${x}px`); box.style.setProperty('--my', `${y}px`)
    if (grip) {
      if (!moved && Math.hypot(e.clientX - grip.x, e.clientY - grip.y) < 4) return
      moved = dragging = true
      travel(grip.cx + e.clientX - grip.x, grip.cy + e.clientY - grip.y)
      return
    }
    // The sky slid under a resting mouse: browsers report that as a move, and it is not one.
    if (e.clientX === rest.x && e.clientY === rest.y) return
    rest = { x: e.clientX, y: e.clientY }
    // Reaching for a company must not make it run away, except at the very edge, where travelling brings it closer. An open card stays put.
    const brink = Math.min(x, y, b.width - x, b.height - y) < 56 && (e.target as Element).closest('.rival, .spot')
    const free = (idle(e) || brink) && !held && !visited && !calm.matches
    push.x = free ? pull(x, b.width) : 0; push.y = free ? pull(y, b.height) : 0
    if ((push.x || push.y) && !running) running = requestAnimationFrame(step)
  }
  // Another pair starts with nothing chosen, unless the investor is in it too.
  $effect(() => { void c.left; void c.right; untrack(() => { over = rival = visited = null; goHome() }) })
</script>

<svelte:window onpointerup={letGo} onblur={leave} onkeydown={(e) => { over = null; if (e.key === 'Escape' && !document.querySelector('dialog[open]')) close() }} />
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class={['sky', phone && 'phone', lit && 'busy', dragging && 'dragging']} style:height="{height}px" bind:clientWidth={width} bind:this={box} onpointermove={drift} onpointerdown={grab} onpointerleave={leave}>
  {#if width}{@const [W, H] = [width + 2 * beyond.x, height + 2 * beyond.y]}
    <div class="nebula" aria-hidden="true"></div><div class="light" aria-hidden="true"></div>
    <svg class="far" bind:this={far} width={W} height={H} viewBox="{-beyond.x} {-beyond.y} {W} {H}" style:left="{-beyond.x}px" style:top="{-beyond.y}px" aria-hidden="true">{#each plan.dust as d, i}<circle cx={d.x} cy={d.y} r={i % 5 ? 0.8 : 1.3} />{/each}</svg>
    <div class="world" bind:this={world}>
      {#each plan.ends as e, k}<div class="corona" aria-hidden="true" style:left="{e.x}px" style:top="{e.y}px" style:--r="{phone ? 44 : 120}px" style:--late="{k * 2.4}s"></div>{/each}
      <svg width={W} height={H} viewBox="{-beyond.x} {-beyond.y} {W} {H}" style:left="{-beyond.x}px" style:top="{-beyond.y}px" aria-hidden="true">
        <defs>
          <radialGradient id="sky-glow"><stop stop-color="#ffe9bd" stop-opacity=".6" /><stop offset=".25" stop-color="#f4c56f" stop-opacity=".2" /><stop offset="1" stop-color="#f4c56f" stop-opacity="0" /></radialGradient>
          <radialGradient id="sky-sun" cx=".38" cy=".34"><stop stop-color="#fffdf6" /><stop offset=".55" stop-color="#ffe6b0" /><stop offset="1" stop-color="#e2a648" /></radialGradient>
          <radialGradient id="sky-heart"><stop stop-color="var(--star)" stop-opacity=".5" /><stop offset="1" stop-color="var(--star)" stop-opacity="0" /></radialGradient>
          <!-- Bright where it leaves the investor and where it arrives, and hardly there on the way. -->
          {#each plan.ends as e, k}<linearGradient id="sky-thread-{k}" gradientUnits="userSpaceOnUse" x1={e.x} x2={(plan.ends[0].x + plan.ends[1].x) / 2} y1="0" y2="0"><stop stop-color="#ffe2a6" stop-opacity=".95" /><stop offset=".34" stop-color="#f0b965" stop-opacity=".42" /><stop offset=".7" stop-color="#e79c62" stop-opacity=".34" /><stop offset="1" stop-color="#ffd591" stop-opacity=".9" /></linearGradient>{/each}
        </defs>
        {#each around as o (o.id)}<g class={['cluster', reach.companies.has(o.id) && 'lit']} style:transform-origin="{o.x}px {o.y}px"><circle class="haze" cx={o.x} cy={o.y} r={16 + Math.sqrt(o.backers.size) * 5} fill="url(#sky-heart)" />{#each o.spokes as s}<line x1={o.x} y1={o.y} x2={s.x} y2={s.y} /><circle cx={s.x} cy={s.y} r="1.5" />{/each}<path class="heart" transform="translate({o.x} {o.y})" d={flare(7 + Math.sqrt(o.backers.size) * 1.6)} /><circle class="heart" cx={o.x} cy={o.y} r="2.4" /></g>{/each}
        {#key active ?? company?.id}{#each reach.beams as [a, b]}<path class="beam" pathLength="1" d={arc(a, b)} />{/each}{/key}
        {#key `${c.left}/${c.right}`}
          {#each alone as a (a.id)}<g class={['alone', reach.stars.has(a.id) && 'on']}><line x1={a.end.x} y1={a.end.y} x2={a.x} y2={a.y} /><g transform="translate({a.x} {a.y})"><path class="flare" d={flare(size(a.id) * 2.1)} /><circle r={size(a.id) * 0.62} /></g></g>{/each}
          {#each shared as s, i (s.id)}{@const r = size(s.id)}<g class={['bond', reach.stars.has(s.id) && 'on']} style:--wait="{i * 45}ms">
            <path class="thread" pathLength="1" stroke="url(#sky-thread-0)" d={thread(s, plan.ends[0])} /><path class="thread" pathLength="1" stroke="url(#sky-thread-1)" d={thread({ x: s.to + 7, y: s.y }, plan.ends[1])} />
            <g transform="translate({s.x} {s.y})"><circle class="aura" r={r * 4.6} fill="url(#sky-glow)" /><path class="flare" d={flare(r * 2.9)} /><circle class="core" r={r * 0.78} /></g></g>{/each}
          {#each plan.ends as e, k}<g transform="translate({e.x} {e.y})"><g class="sun">
            <g class="ring">{#each rings[k]! as t}<line class={[t.both && 'both']} x1="0" x2="0" y1={phone ? -17 : -26} y2={phone ? -21 : t.both ? -34 : -31} transform="rotate({t.turn})" />{/each}</g>
            <path class="flare" d={flare(phone ? 30 : 60)} /><circle r={phone ? 9 : 14} fill="url(#sky-sun)" /></g></g>{/each}
        {/key}
      </svg>
      <!-- Everything that keeps moving is in this small picture of its own, so the browser never has to redraw the big one behind it. -->
      <svg class={['alive', !seen && 'asleep']} {width} {height} aria-hidden="true">
        <!-- The money moves from the investor to the company. -->
        {#each moving as s, i (s.id)}<g class={[lit && 'fast']} style:--late="{i * 1.3}s"><path class="money" pathLength="1" d={thread(s, plan.ends[0])} /><path class="money" pathLength="1" d={thread({ x: s.to + 7, y: s.y }, plan.ends[1])} /></g>{/each}
        {#if !lit}{#each glints as g, i (g.id)}<path class="glint" style:--late="{i * 0.9}s" d={flare(size(g.id) * 4.4)} style:translate="{g.x}px {g.y}px" />{/each}{/if}
      </svg>
      {#each alone as a (a.id)}<!-- svelte-ignore a11y_click_events_have_key_events --><span class="spot" onpointermove={(e) => point(e, a.id)} onpointerleave={() => (over = null)} onclick={() => hold(a.id)} style:left="{a.x}px" style:top="{a.y}px">{#if active === a.id && !(held === a.id)}<em>{a.name}</em>{/if}</span>{/each}
      {#each around as o (o.id)}<button class={['rival', reach.companies.has(o.id) && 'lit']} tabindex="-1" aria-label="About {o.name}" style:left="{o.x}px" style:top="{o.labelY}px" style:--up="{o.y - o.labelY - 34}px" onpointermove={(e) => { if (intended(e)) rival = o.id }} onpointerleave={() => (rival = null)} onclick={() => visit(o.id)}>{o.name}</button>{/each}
      {#each plan.ends as e, k}<button class={['ends', k && 'right']} tabindex={labelled ? 0 : -1} aria-hidden={!labelled} aria-haspopup="dialog" aria-label="{c.names[k]}, change company" style:left="{e.x}px" style:top="{e.y}px" style:font-size="{title}px" onclick={() => onchange(k)}>{c.names[k]}{#if !phone}<svg class="chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 4 6 8.5 10.5 4" /></svg>{/if}{#if labelled}<small><b>{(k ? c.rightOnly : c.leftOnly).length}</b> backed only {c.names[k]}</small>{/if}</button>{/each}
      {@render children?.()}
      <!-- svelte-ignore a11y_no_redundant_roles -->
      <ul role="list" aria-label="Investors on record for both {c.names[0]} and {c.names[1]}" onfocusin={(e) => { if (away && (e.target as Element).matches(':focus-visible')) goHome() }}>{#each [...shared].sort((a, b) => a.y - b.y) as s (s.id)}<li><button class={['backer', reach.stars.has(s.id) && 'on']} data-star={s.id} style:left="{s.from}px" style:top="{s.y}px" style:font-size="{text}px" aria-pressed={held === s.id} onclick={() => hold(s.id)} onpointermove={(e) => point(e, s.id)} onpointerleave={() => (over = null)}>{s.name}</button></li>{/each}</ul>
      <!-- Real sliders: the arrow keys walk through the investors of only one company, without one tab stop each. -->
      {#each [c.leftOnly, c.rightOnly] as list, k}{#if list.length}{@const at = Math.max(0, list.findIndex((x) => x.id === held))}
        <input class={['walk', k && 'right']} type="range" min="0" max={list.length - 1} value={at} style:left="{plan.ends[k]!.x}px" style:top="{plan.ends[k]!.y}px" aria-label="Investors on record for {c.names[k]} only" aria-valuetext="{list[at]!.name}, {at + 1} of {list.length}" oninput={(e) => { over = visited = null; picked = list[+e.currentTarget.value]!.id }} />{/if}{/each}
      <div class={['holder', phone && 'sheet']} bind:this={line} bind:offsetHeight={cardHeight} style:left={spot ? `${spot.x}px` : undefined} style:top={spot ? `${spot.y}px` : undefined} style:width={phone ? undefined : `${CARD}px`}>
        {#if kept}{#key kept.id}<div class="arrive"><StarCard {atlas} {evidence} {evidenceState} {onretry} summary={c} backer={kept} also={alsoNames} onclose={close} /></div>{/key}
        {:else if visiting}{#key visiting.id}<div class="arrive"><CompanyCard id={visiting.id} name={visiting.name} backers={known(visiting.backers)} pair={c.names} common={visiting.common} oncompare={compare} onclose={close} /></div>{/key}{/if}
      </div>
    </div>
    <p class={['said', !phone && (!!held || !!visited) && 'told']} role="status">
      {#if company}<b>{company.name}</b> {say(company.backers.size, 'investor')} on record{met ? `, ${met} of them lit here` : ''}. Click for more.
      {:else if now}{@const more = also(now.id).length}<b>{now.name}</b> {said(now)}{#if more}{' '}Also backed {more} other {more === 1 ? 'company' : 'companies'}.{/if}
      {:else}{named.length < c.shared.length ? `${named.length} of the ${c.shared.length} shared investors are named here. ` : ''}{phone ? 'Tap a star to see where its money went.' : `Move to an edge, drag or scroll to reach ${around.length} more companies.`}{/if}
    </p>
    {#if !phone}
      <div class="atlas-map">
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <svg viewBox="{-beyond.x} {-beyond.y} {W} {H}" width={MAP} aria-hidden="true" onclick={(e) => { const b = e.currentTarget.getBoundingClientRect(); travel(width / 2 + beyond.x - ((e.clientX - b.left) / b.width) * W, height / 2 + beyond.y - ((e.clientY - b.top) / b.height) * H) }}>
          {#each around as o (o.id)}<circle class={[reach.companies.has(o.id) && 'lit']} cx={o.x} cy={o.y} r={14 + Math.sqrt(o.backers.size) * 5} />{/each}{#each plan.ends as e}<circle class="gold" cx={e.x} cy={e.y} r="44" />{/each}
        </svg>
        <i bind:this={frame} style:left="{(beyond.x / W) * MAP}px" style:top="{(beyond.y / W) * MAP}px" style:width="{(width / W) * MAP}px" style:height="{(height / W) * MAP}px"></i>
        {#if away}<button class="home-again" onclick={goHome}>Back to {c.names[0]} and {c.names[1]}</button>{/if}
      </div>
    {/if}
  {/if}
</div>

<style>
  .sky { position: relative; overflow: clip; }
  .sky:not(.phone) { cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; } .dragging, .dragging * { cursor: grabbing !important; }
  .world { position: absolute; inset: 0; will-change: transform; } .far { will-change: transform; } .far circle { fill: var(--star); opacity: 0.4; }
  svg { position: absolute; top: 0; left: 0; }
  .nebula { position: absolute; inset: 0; background: var(--nebula); }
  .light { position: absolute; width: 640px; height: 640px; left: -320px; top: -320px; border-radius: 50%; background: radial-gradient(closest-side, var(--torch), transparent); transform: translate(var(--mx, 70vw), var(--my, 40vh)); opacity: 0; transition: opacity 0.4s; pointer-events: none; } .sky:hover .light { opacity: 1; }
  line { stroke: var(--star); stroke-width: 0.7; }

  .cluster { opacity: 0.62; transition: opacity 0.25s, transform 0.45s cubic-bezier(0.2, 1.4, 0.4, 1); } .cluster line { opacity: 0.34; transition: opacity 0.25s; } .cluster circle { fill: var(--star); } .cluster .heart { fill: #fff; } .cluster .haze { fill: url(#sky-heart); opacity: 0.45; }
  .busy .cluster { opacity: 0.2; } .busy .cluster.lit { opacity: 1; transform: scale(1.14); } .cluster.lit line { stroke: var(--cool); opacity: 0.9; } .cluster.lit .haze { opacity: 1; }
  .beam { fill: none; stroke: var(--cool); stroke-width: 1.1; stroke-linecap: round; opacity: 0.7; animation: draw 0.5s ease-out backwards; }
  .flare { transform-box: fill-box; transform-origin: center; transition: transform 0.45s cubic-bezier(0.2, 1.4, 0.4, 1); }
  .alone { transition: opacity 0.2s; } .alone line { opacity: 0.38; } .alone circle { fill: #fff; } .alone .flare { fill: var(--star); }
  .alone.on line { opacity: 1; stroke-width: 1.4; stroke: #dbe5fa; } .alone.on circle { fill: #fff; } .alone.on .flare { fill: #fff; transform: rotate(45deg) scale(1.9); }
  .bond { transition: opacity 0.2s; }
  .thread { fill: none; stroke-width: 1.15; stroke-linecap: round; animation: draw 0.9s var(--wait) ease-out backwards; }
  .alive { pointer-events: none; } .alive.asleep * { animation-play-state: paused; }
  .money { fill: none; stroke: #fff3d6; stroke-width: 2; stroke-linecap: round; stroke-dasharray: 0.03 1.2; stroke-dashoffset: 0.04; animation: travel 6.5s calc(1.6s + var(--late)) linear infinite; } .fast .money { stroke: #fff; stroke-width: 3; animation: travel 1.1s linear infinite; }
  .glint { fill: #fff6e0; opacity: 0; animation: glint 8.1s var(--late) ease-in-out infinite; }
  .core { fill: #fff6e0; } .bond .flare { fill: #ffd98f; } .aura { opacity: 0.5; transition: opacity 0.2s; }
  .bond.on .thread { stroke: #ffe3a8; stroke-width: 1.8; } .bond.on .aura { opacity: 1; } .bond.on .flare { fill: #fff0cc; transform: rotate(45deg) scale(1.5); }
  .busy .bond:not(.on) { opacity: 0.2; } .busy .alone:not(.on) { opacity: 0.25; }
  .corona { position: absolute; width: calc(var(--r) * 2); height: calc(var(--r) * 2); margin: calc(var(--r) * -1); border-radius: 50%; background: radial-gradient(closest-side, rgb(255 226 168 / 0.5), rgb(244 197 111 / 0.17) 32%, transparent); pointer-events: none; will-change: transform; animation: breathe 6s var(--late) ease-in-out infinite; } .sun .flare { fill: #ffe9bd; opacity: 0.8; }
  .ring line { stroke: var(--star); stroke-width: 1.2; opacity: 0.7; } .ring .both { stroke: var(--gold); stroke-width: 1.6; opacity: 1; }
  /* Dashed only while it is being drawn, so a line at rest is always whole. */
  @keyframes draw { from { stroke-dasharray: 1; stroke-dashoffset: 1; } to { stroke-dasharray: 1; stroke-dashoffset: 0; } }
  @keyframes travel { from { stroke-dashoffset: 0.04; } to { stroke-dashoffset: -1; } }
  @keyframes glint { 0%, 24%, 100% { opacity: 0; } 12% { opacity: 0.95; } }
  @keyframes breathe { 50% { transform: scale(1.18); } }
  .sky:not(.phone) .said:not(.told) { max-width: calc(50% - 150px); padding: 5px 14px; border-radius: 18px; background: color-mix(in srgb, var(--paper) 78%, transparent); }
  @media (prefers-reduced-motion: reduce) { .alive { display: none; } }
  button { padding: 0; border: 0; background: none; }
  .backer, .rival, .ends { position: absolute; font-family: Newsreader, 'Newsreader Backup', Georgia, serif; font-weight: 460; white-space: nowrap; }
  .backer { text-shadow: 0 0 4px var(--paper), 0 0 4px var(--paper); transform: translateY(-50%); line-height: 26px; color: #f8e3b8; transition: color 0.2s, opacity 0.2s; } .backer::after { content: ''; position: absolute; inset: 0 -8px 0 -20px; }
  .phone .backer { line-height: 40px; }
  .busy .backer:not(.on) { opacity: 0.42; } .backer.on { color: #fff; } .backer[aria-pressed='true'] { text-decoration: underline; text-decoration-color: var(--gold); text-underline-offset: 5px; text-decoration-thickness: 2px; }
  .rival { transform: translate(-50%, -50%); font-size: 15px; line-height: 24px; color: var(--muted); transition: color 0.2s, opacity 0.2s; } .rival::after { content: ''; position: absolute; inset: var(--up) -8px 0; } .busy .rival:not(.lit) { opacity: 0.45; } .rival.lit { color: #fff; }
  .ends { transform: translate(calc(-100% + 14px), calc(-100% - 38px)); line-height: 1.1; letter-spacing: -0.015em; color: var(--ink); } .ends.right { transform: translate(-14px, 38px); } .ends:hover { color: var(--gold); }
  .phone .ends { transform: translate(20px, -95%); } .phone .ends.right { transform: translate(calc(-100% - 20px), -5%); }
  .chevron { position: static; display: inline-block; width: 0.32em; margin-left: 0.22em; vertical-align: 0.1em; } .chevron path { fill: none; stroke: var(--gold); stroke-width: 1.5; }
  .ends small { position: absolute; white-space: nowrap; left: 0; right: 0; top: calc(100% + 4px); font: 14px/20px 'Libre Franklin', 'Franklin Backup', Arial, sans-serif; letter-spacing: 0; color: var(--muted); text-align: left; } .ends:not(.right) small { top: auto; bottom: calc(100% + 2px); text-align: right; } .ends small b { color: var(--ink); font-weight: 600; }
  .walk { position: absolute; width: 44px; height: 44px; margin: 0; transform: translate(-50%, -50%); appearance: none; background: none; border-radius: 50%; pointer-events: none; } .walk::-webkit-slider-thumb { appearance: none; width: 1px; height: 1px; } .walk::-moz-range-thumb { width: 1px; height: 1px; border: 0; background: none; } .walk:focus-visible { outline: 2px solid var(--gold); }
  .spot { position: absolute; width: 20px; height: 20px; transform: translate(-50%, -50%); cursor: pointer; } .spot em { position: absolute; z-index: 1; bottom: 24px; left: 50%; transform: translateX(-50%); padding: 3px 10px; border-radius: 12px; background: var(--soft); font: 460 16px/22px Newsreader, 'Newsreader Backup', Georgia, serif; white-space: nowrap; pointer-events: none; }
  .atlas-map { position: absolute; z-index: 2; right: 24px; bottom: 20px; border: 1px solid var(--rule); border-radius: 8px; background: color-mix(in srgb, var(--paper) 72%, transparent); cursor: pointer; } .atlas-map svg { position: static; display: block; height: auto; } .atlas-map circle { fill: var(--star); opacity: 0.5; } .atlas-map .lit { fill: var(--cool); opacity: 1; } .atlas-map .gold { fill: var(--gold); opacity: 1; }
  .atlas-map i { position: absolute; border: 1px solid var(--ink); border-radius: 3px; opacity: 0.7; pointer-events: none; }
  .home-again { position: absolute; right: 0; bottom: calc(100% + 10px); min-height: 38px; padding: 0 16px; border-radius: 19px; background: var(--gold); color: #0b1020; font-size: 14px; font-weight: 600; white-space: nowrap; }
  .said { position: absolute; z-index: 2; left: 24px; bottom: 20px; pointer-events: none; font-size: 14px; line-height: 24px; color: var(--muted); } .said b { margin-right: 4px; font: 500 18px/24px Newsreader, 'Newsreader Backup', Georgia, serif; color: var(--ink); }
  /* The card says the same, and more. Screen readers still hear it here. */
  .told { opacity: 0; }
  .phone .said { left: 20px; right: 20px; bottom: 12px; }
  .holder { position: absolute; z-index: 2; } .arrive { animation: arrive 0.22s ease-out; } @keyframes arrive { from { opacity: 0; transform: translateY(8px); } }
  /* On a phone the card keeps to the foot of the window while the map is there, and stays behind with the map. */
  .sheet { inset: 0 10px; display: flex; align-items: flex-end; pointer-events: none; } .sheet .arrive { position: sticky; bottom: calc(10px + env(safe-area-inset-bottom)); width: 100%; margin-bottom: 10px; pointer-events: auto; }
</style>
