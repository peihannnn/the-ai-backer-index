<script>
  // Throwaway: Compare as beams of light. Same sky as Home 3, but the subject is time: one row per investor, a wing per company, and a longer beam for an earlier first investment.
  import { chartData } from './chart-data.js'
  import { dating, marks } from './dates.js'
  import { roundsOf, usd } from './pair.js'
  let { atlas, evidence } = $props()
  const W = 1440, H = 900, MID = 930, WING = 342, ORBS = 150, TOP = 222, LOW = 768, ROSE = '#ff8fb0', BLUE = '#86b8ff', GOLD = '#ffcb6b'
  const data = chartData(atlas, evidence), { companies } = data, TONE = { a: ROSE, both: GOLD, b: BLUE }
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`, when = dating(atlas)
  // Drops "Venture Partners" and the like, unless what is left says too little.
  const TAIL = [' Venture Partners', ' Capital Partners', ' Capital Management', ' Investment Group', ' Investment Management', ' Partners', ' Management', ' Group']
  const short = (n) => { if (n.length < 17 || n.startsWith('The ')) return n; const t = TAIL.find((x) => n.endsWith(x) && n.length - x.length > 4); return t ? n.slice(0, -t.length) : n }

  let widths = $state.raw(new Map())
  const wide = (t) => { const known = widths; if (!known.has(t)) { const x = document.createElement('canvas').getContext('2d'); x.font = "600 13px 'Libre Franklin', Arial, sans-serif"; known.set(t, x.measureText(t).width) } return known.get(t) }
  document.fonts.load("600 13px 'Libre Franklin'").then(() => document.fonts.ready).then(() => (widths = new Map()))
  const near = (t) => marks(t.records, when), SIDES = [['a', -1], ['b', 1]]

  const asked = new URLSearchParams(location.search), get = (id, or) => companies.find((c) => c.id === id) ?? companies.find((c) => c.id === or)
  let a = $state.raw(get(asked.get('a'), 'openai')), b = $state.raw(get(asked.get('b'), 'anthropic')), group = $state('both'), open = $state.raw(null), hot = $state.raw(null), inside = $state(false)
  let picking = $state(null), typed = $state(''), at = $state(0), w = $state(innerWidth), h = $state(innerHeight), panel = $state()
  if (a === b) b = companies.find((c) => c !== a)
  const order = (l) => l.sort((p, q) => q.backs.size - p.backs.size || p.name.localeCompare(q.name))
  const groups = $derived({ a: order([...a.by.keys()].filter((i) => !b.by.has(i))), both: order([...a.by.keys()].filter((i) => b.by.has(i))), b: order([...b.by.keys()].filter((i) => !a.by.has(i))) })
  // Time runs outwards from today. Recent years get more room, because most of the money is recent; the year lines show how much.
  const orbs = $derived(Object.fromEntries([['a', a], ['b', b]].map(([g, c]) => [g, atlas.series[c.id]?.valuation ? roundsOf(atlas, c.id).filter((o) => o.raised).map((o) => ({ ...o, t: +o.date.slice(0, 4) + (+o.date.slice(5, 7) - 0.5) / 12 })) : []])))
  const END = 2027, first = $derived(Math.min(2022, ...[a, b].flatMap((c) => [...c.by.values()].flatMap((t) => near(t).slice(0, 1).map((m) => Math.floor(m.t)))), ...Object.values(orbs).flat().map((o) => Math.floor(o.t))))
  const grow = $derived(1 + 2.4 / (END - first)), reach = (t) => (Math.pow(grow, END - first) - Math.pow(grow, t - first)) / (Math.pow(grow, END - first) - 1)
  // Shared investors have one name and two beams. The others have one beam, so they stand in two columns.
  const pairs = $derived(group === 'both'), gap = $derived(pairs ? 92 : 186)
  const years = $derived.by(() => { const out = []; let last = -99; const k = (WING + 92 - gap) / WING; for (let y = END - 1; y >= first; y--) { const d = reach(y) * WING, mid = reach(y + 0.5) * WING; const tag = (mid - last) * k > 40; if (tag) last = mid; out.push({ y, d, mid, tag }) } return out })
  // Rounds keep their date. Where two would overlap, the smaller one takes the nearest clear spot in the band, up or down first, then a little sideways. Pointing at it gives its true date.
  const bubbles = $derived(Object.fromEntries(SIDES.map(([g, d]) => { const put = []
    for (const o of orbs[g].toSorted((p, q) => q.raised - p.raised)) { const x0 = MID + d * (92 + reach(o.t) * WING), r = Math.max(3, Math.sqrt(o.raised) * 2.1); let best = { o, x: x0, y: ORBS, r, cost: 1e9 }
      for (let dx = -40; dx <= 40; dx += 2) for (let y = 116 + r; y <= 184 - r; y += 1) { const x = x0 + dx, cost = Math.abs(y - ORBS) + Math.abs(dx) * 2.5; if (cost < best.cost && put.every((p) => Math.hypot(p.x - x, p.y - y) >= p.r + r + 2)) best = { o, x, y, r, cost } }
      put.push(best) }
    return [g, put] })))
  // A long name in the one-sided lists is cut to its column; the panel has it in full.
  const cutTo = (t, room, px) => { if ((wide(t) * px) / 13 <= room) return t; let k = t.length; while (k > 4 && (wide(t.slice(0, k) + '…') * px) / 13 > room) k--; return t.slice(0, k).trimEnd() + '…' }
  const cells = $derived.by(() => {
    const list = groups[group].map((i) => ({ i, ties: SIDES.map(([g, dir]) => ({ g, dir, tie: (g === 'a' ? a : b).by.get(i) })).filter((q) => q.tie).map((q) => ({ ...q, marks: near(q.tie) })) })).map((c) => ({ ...c, since: Math.min(9999, ...c.ties.flatMap((q) => q.marks.slice(0, 1).map((m) => m.t))) })).sort((p, q) => p.since - q.since || q.i.backs.size - p.i.backs.size || p.i.name.localeCompare(q.i.name))
    const rows = pairs ? list.length : Math.ceil(list.length / 2), step = Math.min(pairs ? 84 : 58, (LOW - TOP) / Math.max(1, rows)), start = TOP + Math.min(34, (LOW - TOP - rows * step) / 2)
    const size = Math.max(11.5, Math.min(16, step * 0.52)), head = Math.max(2.4, Math.min(4.6, 1.5 + step * 0.055)), halo = Math.max(7, Math.min(20, step * 0.42)), glow = Math.max(4, Math.min(15, step * 0.3))
    const out = list.map((c, k) => { const row = pairs ? k : Math.floor(k / 2), side = pairs ? 0 : k % 2 ? 1 : -1, y = start + (row + 0.5) * step
      return { ...c, y, side, step, size, head, halo, glow, name: pairs ? short(c.i.name) : cutTo(short(c.i.name), gap - 24, Math.min(13, size)), beams: c.ties.map((q) => { const dir = pairs ? q.dir : side, x0 = MID + dir * gap, wing = WING + 92 - gap, m = q.marks.map((k) => ({ ...k, x: x0 + dir * Math.max(5, reach(k.t) * wing) })); return { ...q, dir, x0, m, end: m.length ? m[0].x : x0 + dir * 34 } }) } })
    // The same date down a whole column is said once, where it starts.
    out.forEach((c, k) => { const up = out[k - (pairs ? 1 : 2)]; for (const q of c.beams) q.again = !!up && up.beams.some((o) => o.dir === q.dir && (o.m[0]?.say ?? '') === (q.m[0]?.say ?? '')) })
    return out
  })
  const fan = (q, y, head, tail) => `M${q.end} ${y - head}L${q.x0} ${y - tail}L${q.x0} ${y + tail}L${q.end} ${y + head}Z`
  let orb = $state.raw(null)
  const joined = (c) => !orb || c.beams.some((q) => q.g === orb.g && q.m.some((m) => m.key === orb.o.key))
  const lead = $derived(['a', 'b'].map((g) => { const c = g === 'a' ? a : b, all = groups.both.map((i) => ({ i, m: near(c.by.get(i))[0] })).filter((q) => q.m).sort((p, q) => p.m.t - q.m.t), tied = all.filter((q) => q.m.say === all[0].m.say); return all.length ? { g, c, say: all[0].m.say, who: tied.length > 2 ? `${tied.length} investors` : tied.map((q) => short(q.i.name)).join(' and ') } : null }).filter(Boolean))
  // As on Home 3: while the mouse is on the panel, pointing lights the chart but never swaps the list under the mouse.
  const now = $derived(hot ?? open), told = $derived(inside ? open : now), fit = $derived(Math.min(w / W, h / H))
  const says = $derived({ a: `back only ${a.name}`, both: 'back both', b: `back only ${b.name}` })
  function choose(x, y) { a = x; b = y; group = 'both'; open = hot = orb = null; const q = new URLSearchParams(location.search); q.set('a', x.id); q.set('b', y.id); history.replaceState(null, '', `?${q}`) }
  function pick(g) { group = g; open = orb = null }
  $effect(() => { void told; void group; panel?.scrollTo(0, 0) })

  // Newest first, but a record about a dated round tells more than a passing mention.
  const best = (records) => records.toReversed().sort((p, q) => !!(q.roundId || q.round) - !!(p.roundId || p.round)).slice(0, 2)
  const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '')
  const found = $derived.by(() => { if (!picking) return []; const other = picking === 'a' ? b : a, q = plain(typed).trim(); return companies.filter((c) => c !== other && c !== (picking === 'a' ? a : b) && (!q || plain(c.full).split(' ').some((_, i, all) => all.slice(i).join(' ').startsWith(q)))).map((c) => ({ c, n: [...c.by.keys()].filter((i) => other.by.has(i)).length })).sort((p, q) => q.n - p.n || q.c.by.size - p.c.by.size).slice(0, 8) })
  function take(x) { if (!x) return; const side = picking; picking = null; typed = ''; document.activeElement?.blur(); if (side === 'a') choose(x.c, b); else choose(a, x.c) }
  function typing(e) { e.stopPropagation(); if (e.key === 'ArrowDown') { at = Math.min(at + 1, found.length - 1); e.preventDefault() } else if (e.key === 'ArrowUp') { at = Math.max(at - 1, 0); e.preventDefault() } else if (e.key === 'Enter') take(found[at]); else if (e.key === 'Escape') e.currentTarget.blur() }

  // Other pairs worth a look: the most shared investors, no company more than twice.
  const PAIRS = (() => { const all = [], used = new Map(); companies.forEach((x, i) => companies.slice(i + 1).forEach((y) => { const n = [...x.by.keys()].filter((k) => y.by.has(k)).length; if (n > 1) all.push({ x, y, n }) })); return all.sort((p, q) => q.n - p.n || q.x.by.size + q.y.by.size - p.x.by.size - p.y.by.size).filter((p) => { if ([p.x, p.y].some((c) => (used.get(c) ?? 0) > 1)) return false; for (const c of [p.x, p.y]) used.set(c, (used.get(c) ?? 0) + 1); return true }).slice(0, 7) })()
  const offers = $derived(PAIRS.filter((p) => !([p.x, p.y].includes(a) && [p.x, p.y].includes(b))).slice(0, 6))
  const dust = Array.from({ length: 280 }, (_, i) => [((Math.sin(i * 91.7) * 43758.5) % 1 + 1) % 1, ((Math.sin(i * 37.3 + 5) * 24634.6) % 1 + 1) % 1, ((Math.sin(i * 12.1 + 9) * 9631.4) % 1 + 1) % 1])
  window.compare = { data, groups: () => groups, cells: () => cells, orbs: () => orbs, group: (g) => pick(g), choose: (x, y) => choose(get(x), get(y)), pairs: () => PAIRS.map((p) => [p.x.id, p.y.id]) }
</script>

<svelte:window bind:innerWidth={w} bind:innerHeight={h} onkeydown={(e) => { if (e.key === 'Escape') open = null }} />

{#snippet picker(side, me)}<div class="c-pick" style:--c={TONE[side]}>
  <input value={picking === side ? typed : me.name} placeholder={me.name} onfocus={() => { picking = side; typed = ''; at = 0 }} onblur={() => { if (picking === side) picking = null }} oninput={(e) => { typed = e.currentTarget.value; at = 0 }} onkeydown={typing} role="combobox" aria-label={side === 'a' ? 'First company' : 'Second company'} aria-expanded={picking === side} aria-controls="c-found-{side}" aria-activedescendant={picking === side && found[at] ? `c-${side}${at}` : undefined} />
  {#if picking === side}<ul id="c-found-{side}" role="listbox" class={side}>{#each found as x, i (x.c.id)}<li id="c-{side}{i}" role="option" aria-selected={i === at} onpointerdown={(e) => { e.preventDefault(); take(x) }} onpointerenter={() => (at = i)}><span>{x.c.name}</span><small>{x.n ? `${x.n} shared` : 'none shared'}</small></li>{:else}<li class="c-none">No company by that name on record</li>{/each}</ul>{/if}</div>{/snippet}
{#snippet proof(tie, c)}<h3 style:color={c}>{tie.b.name}</h3>{#if tie.caveat}<em>{tie.caveat}</em>{/if}{#each best(tie.records) as r}{#if r.quote}<blockquote>“{r.quote}”</blockquote>{:else}<p class="c-ours">Our note: {r.note}{r.year && !r.note.includes(r.year) ? ` (${r.year})` : ''}</p>{/if}<p class="c-src">{#each data.sourceOf(r) as q, i}{i ? ' · ' : ''}<a href={q.url} target="_blank" rel="noreferrer">{q.name}</a>{q.date ? `, ${q.date}` : ''}{/each}</p>{/each}{/snippet}

<div class="c-sky"><svg width="100%" height="100%" aria-hidden="true">{#each dust as [x, y, z]}<circle cx="{x * 100}%" cy="{y * 100}%" r={z > 0.93 ? 1.2 : 0.6} fill="#d6e4ff" opacity={0.08 + z * z * 0.4} />{/each}</svg></div>
<main class="c-stage" style:transform="translate(-50%, -50%) scale({fit})">
  <svg class="c-chart" viewBox="0 0 {W} {H}" width={W} height={H} role="img" aria-label="{groups[group].length} {says[group]}. {cells.map((c) => `${c.i.name}: ${c.beams.map((q) => `${q.tie.b.name}, ${q.m[0]?.say ?? 'date not stated'}`).join('; ')}`).join('. ')}">
    <defs>{#each [-1, 1] as d}{#each ['a', 'b'] as g}
        <linearGradient id="c-f{g}{d}" x1={d < 0 ? 0 : 1} x2={d < 0 ? 1 : 0}><stop stop-color={TONE[g]} stop-opacity=".6" /><stop offset=".45" stop-color={TONE[g]} stop-opacity=".2" /><stop offset=".93" stop-color={TONE[g]} stop-opacity="0" /></linearGradient>
        <linearGradient id="c-t{g}{d}" x1={d < 0 ? 0 : 1} x2={d < 0 ? 1 : 0}><stop stop-color="#fff" /><stop offset=".12" stop-color={TONE[g]} /><stop offset="1" stop-color={TONE[g]} stop-opacity="0" /></linearGradient>{/each}{/each}
      {#each ['a', 'b'] as g}<radialGradient id="c-h{g}"><stop stop-color="#fff" stop-opacity=".9" /><stop offset=".22" stop-color={TONE[g]} stop-opacity=".62" /><stop offset=".55" stop-color={TONE[g]} stop-opacity=".16" /><stop offset="1" stop-color={TONE[g]} stop-opacity="0" /></radialGradient>{/each}
      <linearGradient id="c-row" x1="0" x2="1"><stop stop-color="#fff" stop-opacity="0" /><stop offset=".25" stop-color="#fff" stop-opacity=".085" /><stop offset=".75" stop-color="#fff" stop-opacity=".085" /><stop offset="1" stop-color="#fff" stop-opacity="0" /></linearGradient>
      <linearGradient id="c-lines" x2="0" y2="1"><stop stop-color="#fff" /><stop offset=".7" stop-color="#fff" /><stop offset="1" stop-color="#000" /></linearGradient><mask id="c-linemask" maskUnits="userSpaceOnUse" x="0" y="200" width={W} height="580"><rect y="200" width={W} height="580" fill="url(#c-lines)" /></mask>
      {#each ['a', 'b'] as g}<radialGradient id="c-o{g}"><stop stop-color={TONE[g]} stop-opacity=".15" /><stop offset=".7" stop-color={TONE[g]} stop-opacity=".3" /><stop offset="1" stop-color={TONE[g]} stop-opacity=".7" /></radialGradient>{/each}
      <linearGradient id="c-fall" x2="0" y2="1"><stop stop-color="#000" /><stop offset=".22" stop-color="#fff" /><stop offset=".8" stop-color="#fff" /><stop offset="1" stop-color="#000" /></linearGradient><mask id="c-fade" maskUnits="userSpaceOnUse" x="0" y="70" width={W} height="740"><rect y="70" width={W} height="740" fill="url(#c-fall)" /></mask>
      <radialGradient id="c-sun" gradientUnits="userSpaceOnUse" cx={MID} cy="490" r="330" gradientTransform="translate({MID} 0) scale(.5 1) translate({-MID} 0)"><stop stop-color={TONE[group]} stop-opacity=".2" /><stop offset="1" stop-color={TONE[group]} stop-opacity="0" /></radialGradient>
      {#each SIDES as [g, d]}<linearGradient id="c-v{g}" gradientUnits="userSpaceOnUse" x1={MID} x2={MID + d * (110 + WING)}><stop stop-color={TONE[pairs ? g : group]} stop-opacity=".02" /><stop offset=".75" stop-color={TONE[pairs ? g : group]} stop-opacity=".09" /><stop offset="1" stop-color={TONE[pairs ? g : group]} stop-opacity="0" /></linearGradient>{/each}</defs>
    <g mask="url(#c-fade)">
    {#each SIDES as [g, d]}<rect x={d < 0 ? MID - WING - 150 : MID} y="70" width={WING + 150} height="740" fill="url(#c-v{g})" />{/each}
    <rect x={MID - 180} y="150" width="360" height="640" fill="url(#c-sun)" />
    </g>

    {#each SIDES as [side, d]}{@const g = pairs ? side : group}{@const c = g === 'a' ? a : b}{@const wing = WING + 92 - gap}
      {#if pairs || d < 0}<text class="c-name" x={pairs ? MID + d * (92 + WING / 2) : MID} y={pairs ? 104 : 150} fill={TONE[g]}>{c.name}<tspan class="c-of" dx="12">{pairs ? count(c.by.size, 'investor', 'investors') : count(groups[g].length, 'investor of its own', 'investors of its own')}</tspan></text>{/if}
      <g mask="url(#c-linemask)">{#each years as y (y.y)}{#if y.tag}<line x1={MID + d * (gap + y.d * (wing / WING))} x2={MID + d * (gap + y.d * (wing / WING))} y1={TOP - 10} y2={LOW} stroke="#a9c8ff" opacity=".13" />{/if}{/each}</g>
      {#each years as y (y.y)}{#if y.tag}<text class="c-year" x={MID + d * (gap + y.mid * (wing / WING))} y={TOP - 18}>{y.y}</text>{/if}{/each}
      {#if pairs && orbs[g].length}<line x1={MID + d * gap} x2={MID + d * (gap + wing)} y1={ORBS} y2={ORBS} stroke={TONE[g]} opacity=".28" />{/if}
      {#if pairs}{#each bubbles[g] as q (q.o.key)}<!-- svelte-ignore a11y_no_static_element_interactions --><g class="c-orb" opacity={orb && orb.o !== q.o ? 0.35 : 1} onpointerenter={() => { orb = { ...q, g }; hot = null }} onpointerleave={() => (orb = null)}><circle cx={q.x} cy={q.y} r={q.r} fill="#0b1728" /><circle cx={q.x} cy={q.y} r={q.r} fill="url(#c-o{g})" stroke={orb?.o === q.o ? '#fff' : TONE[g]} /><circle cx={q.x} cy={q.y} r={Math.max(8, q.r)} fill="transparent" />{#if q.r > 16}<text class="c-sum" x={q.x} y={q.y + 4.5}>{usd(q.o.raised)}</text>{/if}</g>{/each}{/if}{/each}
    {#if pairs && (orbs.a.length || orbs.b.length)}<text class="c-hint" x={MID} y={ORBS - 3}>Money raised,</text><text class="c-hint" x={MID} y={ORBS + 13}>round by round</text>{/if}

    {#key a.id + b.id + group}{#each cells as c, k (c.i.id)}{@const on = now ? c.i === now : joined(c)}
      <!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
      <g class="c-ray" data-id={c.i.id} opacity={on ? 1 : 0.24} onpointerenter={() => (hot = c.i)} onpointerleave={() => (hot = null)} onclick={() => (open = c.i)}>
        <rect x={c.side > 0 ? MID : MID - 92 - WING - 60} y={c.y - c.step / 2} width={c.side ? 152 + WING : 304 + WING * 2} height={c.step} fill={c.i === now ? 'url(#c-row)' : 'transparent'} />
        {#each c.beams as q (q.g)}<g class="c-shoot" style:--at="{k * 26}ms" style:transform-origin="{q.x0}px {c.y}px">
            {#if q.m.length}<path d={fan(q, c.y, 1.6, c.glow)} fill="url(#c-f{q.g}{q.dir})" /><path d={fan(q, c.y, 1.7, 0.5)} fill="url(#c-t{q.g}{q.dir})" />
            {:else}<line x1={q.x0} x2={q.end} y1={c.y} y2={c.y} stroke={TONE[q.g]} stroke-dasharray="2 4" opacity=".7" />{/if}</g>
          <g class="c-late" style:--at="{300 + k * 26}ms">{#each q.m as m, j (m.key)}{@const mark = orb && orb.g === q.g && orb.o.key === m.key}
              {#if !j || mark}<circle cx={m.x} cy={c.y} r={c.halo * (mark && j ? 0.8 : 1)} fill="url(#c-h{q.g})" />{/if}
              <circle cx={m.x} cy={c.y} r={j ? (mark ? 3 : 1.7) : c.head} fill={m.exact ? '#fff' : '#0b1728'} stroke={m.exact ? 'none' : '#fff'} stroke-width="1.4" opacity={j && !mark ? 0.85 : 1} />{/each}
            {#if !q.again || c.i === now}<text class="c-when" x={q.end + q.dir * (c.head + 9)} y={c.y + 4} text-anchor={q.dir < 0 ? 'end' : 'start'} fill={TONE[q.g]}>{q.m[0]?.say ?? 'no date'}</text>{/if}</g>{/each}
        <text class={['c-who', !c.side && 'c-both']} x={c.side ? MID + c.side * (gap - 13) : MID} y={c.y + c.size * 0.34} text-anchor={c.side ? (c.side < 0 ? 'start' : 'end') : 'middle'} style:font-size="{c.side ? Math.min(13, c.size) : c.size + 2}px" fill={c.i === now ? '#fff' : c.side ? '#e6edfa' : GOLD}>{c.name}</text></g>{/each}{/key}
    {#if !cells.length}<text class="c-empty" x={MID} y="470">Nobody on record</text><text class="c-empty" x={MID} y="498">{says[group].replace('back ', 'backs ')}</text>{/if}
    {#if orb}{@const n = cells.filter(joined).length}<g class="c-tip" transform="translate({orb.x} {orb.y + orb.r + 9})"><rect x="-108" width="216" height="44" rx="8" /><text y="18"><tspan class="c-tipn">{usd(orb.o.raised)}</tspan>  {orb.o.key.endsWith('ipo') ? 'IPO, ' : ''}{new Date(orb.o.date + 'T12:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</text><text y="35" class="c-tips">{n ? `${n} of these ${cells.length} took part, on record` : 'None of these on record for it'}</text></g>{/if}
    {#each [['a', MID - 280], ['both', MID], ['b', MID + 280]] as [g, x]}<!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
      <g class="c-count" opacity={group === g ? 1 : 0.8} onclick={() => pick(g)}><rect x={x - 120} y="774" width="240" height="44" fill="transparent" /><text {x} y="804" fill={TONE[g]}><tspan class="c-num">{groups[g].length}</tspan> {g === 'both' ? 'both' : `only ${g === 'a' ? a.name : b.name}`}</text>{#if group === g}<line x1={x - 26} x2={x + 26} y1="815" y2="815" stroke={TONE[g]} stroke-width="2" stroke-linecap="round" />{/if}</g>{/each}
  </svg>

  <div class="c-head"><b>The AI Backer Index</b><a href="?view=both">Star chart</a><span>About</span></div>
  <h1>Who invested<br />in both?</h1>
  <div class="c-pair">{@render picker('a', a)}<button class="c-swap" onclick={() => choose(b, a)} aria-label="Swap the two companies">⇄</button>{@render picker('b', b)}</div>

  <div class="c-panel" role="region" aria-label="Investors" onpointerenter={() => (inside = true)} onpointerleave={() => { inside = false; hot = null }}>
    {#if told}
      <div class="c-title"><h2>{told.name}</h2>{#if open}<button class="c-x" onclick={() => (open = null)} aria-label="Close {told.name}">×</button>{/if}</div>
      <p class="c-sub">Backs {count(told.backs.size, 'company', 'companies')}. <a href="?view=both&investor={told.id}">See its constellation</a></p>
      <div class="c-list" bind:this={panel}>{#if a.by.has(told)}{@render proof(a.by.get(told), ROSE)}{/if}{#if b.by.has(told)}{@render proof(b.by.get(told), BLUE)}{/if}</div>
    {:else}
      <div class="c-title"><h2 style:color={TONE[group]}><b>{groups[group].length}</b> {says[group]}</h2></div>
      <div class="c-split">{#each ['a', 'both', 'b'] as g}{#if groups[g].length}<button style:flex={groups[g].length} style:background={TONE[g]} aria-pressed={group === g} aria-label="{groups[g].length} {says[g]}" onclick={() => pick(g)}></button>{/if}{/each}</div>
      {#if pairs && lead.length}<p class="c-lead">{#each lead as l}<span>First of these into <b style:color={TONE[l.g]}>{l.c.name}</b>: {l.who}, {l.say}</span>{/each}</p>{/if}
      <p class="c-key"><span>Investor</span><span>AI companies backed</span></p>
      <ul class="c-list" bind:this={panel}>{#each groups[group] as i (i.id)}<li><button class="c-row" onclick={() => { open = i; hot = null }} onpointerenter={() => (hot = i)} onpointerleave={() => (hot = null)}><i style:background={TONE[group]}></i><span>{i.name}</span><small>{i.backs.size}</small></button></li>{:else}<li class="c-none">Nobody on record</li>{/each}</ul>
    {/if}
  </div>
  <p class="c-note">Longer beam: earlier first investment. Hollow dot: only the year is known.</p>

  <div class="c-offers"><span>Also<br />compare</span>{#each offers as p (p.x.id + p.y.id)}<button onclick={() => choose(p.x, p.y)} aria-label="Compare {p.x.name} and {p.y.name}, {p.n} shared"><svg viewBox="0 0 40 26" width="40" height="26" aria-hidden="true"><circle cx="14" cy="13" r="11.5" fill="{ROSE}22" stroke={ROSE} /><circle cx="26" cy="13" r="11.5" fill="{BLUE}22" stroke={BLUE} /><text x="20" y="17">{p.n}</text></svg><span>{p.x.name}<br />{p.y.name}</span></button>{/each}</div>
</main>

<style>
  .c-sky { position: fixed; inset: 0; background: radial-gradient(ellipse at 64% 50%, #0e2136, #07111f 55%, #03070d); }
  .c-stage { position: fixed; left: 50%; top: 50%; width: 1440px; height: 900px; max-width: none; margin: 0; padding: 0; color: #fff; font: 14px/1.4 'Libre Franklin', Arial, sans-serif; } .c-chart { position: absolute; inset: 0; user-select: none; -webkit-user-select: none; } .c-chart text { pointer-events: none; }
  button { padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; } button:focus-visible, a:focus-visible { outline: 2px solid #fff; outline-offset: 2px; border-radius: 4px; } ul { margin: 0; padding: 0; list-style: none; } p { margin: 0; }
  .c-head { position: absolute; left: 28px; top: 14px; display: flex; align-items: baseline; gap: 26px; color: #bccbe6; } .c-head b { font: 500 21px Newsreader, serif; color: #fff; } .c-head a { color: inherit; text-decoration: none; } .c-head a:hover { color: #fff; }
  h1 { position: absolute; left: 28px; top: 84px; margin: 0; font: 440 48px/49px Newsreader, serif; letter-spacing: -.025em; }
  .c-pair { position: absolute; z-index: 3; left: 28px; top: 204px; display: flex; align-items: center; gap: 6px; } .c-pick { position: relative; } .c-pick input { width: 172px; height: 42px; padding: 0 12px; box-sizing: border-box; border: 1.5px solid var(--c); border-radius: 21px; background: #0a1828; color: var(--c); font: 500 17px Newsreader, serif; text-align: center; text-overflow: ellipsis; cursor: pointer; outline: none; } .c-pick input:hover, .c-pick input:focus { background: #14263c; box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 30%, transparent); } .c-pick input:focus { cursor: text; } .c-pick input::placeholder { color: var(--c); opacity: .5; }
  .c-swap { width: 28px; height: 28px; border-radius: 50%; color: #bccbe6; font-size: 16px; } .c-swap:hover { background: #ffffff1f; color: #fff; }
  .c-pick ul { position: absolute; top: 48px; left: 0; width: 290px; padding: 6px; box-sizing: border-box; border: 1px solid #a9c8ff40; border-radius: 10px; background: #0c1c30; box-shadow: 0 14px 40px #000a; } .c-pick li { display: flex; justify-content: space-between; align-items: center; min-height: 32px; padding: 0 9px; border-radius: 6px; cursor: pointer; } .c-pick li[aria-selected='true'] { background: #ffffff18; } small { color: #92a6c8; font-size: 12.5px; font-variant-numeric: tabular-nums; } .c-none { color: #92a6c8; }
  .c-panel { position: absolute; left: 28px; top: 276px; width: 372px; height: 574px; display: flex; flex-direction: column; }
  .c-title { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; } .c-title h2 { margin: 0; padding: 0; font: 480 28px/34px Newsreader, serif; letter-spacing: -.01em; } .c-title h2 b { font-weight: 480; font-size: 40px; } .c-x { flex: none; width: 28px; height: 28px; border-radius: 50%; background: #ffffff14; font-size: 18px; line-height: 28px; } .c-x:hover { background: #ffffff2e; }
  .c-sub { margin-top: 2px; color: #bccbe6; } .c-sub a { color: #ffcb6b; }
  .c-split { display: flex; gap: 3px; height: 26px; align-items: center; margin-top: 4px; } .c-split button { height: 8px; min-width: 8px; border-radius: 4px; opacity: .5; transition: height .15s, opacity .15s; } .c-split button:hover, .c-split button[aria-pressed='true'] { height: 13px; opacity: 1; }
  .c-key { display: flex; justify-content: space-between; margin-top: 4px; padding: 0 16px 5px 6px; border-bottom: 1px solid #ffffff1c; font-size: 12px; color: #92a6c8; }
  .c-list { flex: 1; min-height: 0; margin-top: 6px; padding: 2px 8px 26px 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #ffffff30 transparent; mask-image: linear-gradient(#000 calc(100% - 30px), transparent); -webkit-mask-image: linear-gradient(#000 calc(100% - 30px), transparent); }
  .c-row { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 27px; padding: 0 8px 0 6px; border-radius: 5px; text-align: left; } .c-row:hover { background: #ffffff12; } .c-row i { flex: none; width: 8px; height: 8px; border-radius: 50%; } .c-row span { flex: 1; }
  h3 { margin: 14px 0 5px; padding: 0; font: italic 480 19px Newsreader, serif; } em { display: inline-block; margin-bottom: 5px; padding: 1px 8px; border: 1px dashed #ffcb6b99; border-radius: 9px; font-size: 12px; font-style: normal; color: #ffcb6b; } blockquote { margin: 0; padding: 0; border: 0; font: 400 16px/1.42 Newsreader, serif; } .c-ours { color: #dbe5f7; } .c-src { margin: 3px 0 12px; font-size: 12px; color: #92a6c8; } .c-src a { color: #bcd3ff; }
  .c-note { position: absolute; left: 28px; top: 864px; font-size: 12px; color: #92a6c8; white-space: nowrap; }
  .c-offers { position: absolute; left: 462px; right: 20px; top: 826px; display: flex; align-items: center; justify-content: space-between; gap: 6px; } .c-offers > span { color: #92a6c8; font-size: 12.5px; line-height: 16px; } .c-offers button { display: flex; align-items: center; gap: 8px; height: 46px; padding: 0 9px 0 7px; border: 1px solid #a9c8ff2e; border-radius: 9px; text-align: left; font-size: 12px; line-height: 15px; white-space: nowrap; color: #dbe5f7; transition: border-color .2s, background .2s; } .c-offers button:hover { border-color: #ffcb6b; background: #ffffff0d; } .c-offers text { font: 600 12px 'Libre Franklin', sans-serif; fill: #ffcb6b; text-anchor: middle; }
  .c-name { font: italic 480 30px Newsreader, serif; text-anchor: middle; } .c-year { font: italic 440 14px Newsreader, serif; fill: #8fa3c6; text-anchor: middle; } .c-hint { font-size: 12px; fill: #92a6c8; text-anchor: middle; } .c-when { font-size: 12px; font-weight: 500; } .c-orb { cursor: pointer; transition: opacity .2s; }
  .c-of { font: 400 13px 'Libre Franklin', Arial, sans-serif; fill: #a9bbda; letter-spacing: 0; } .c-sum { font: 500 14px Newsreader, serif; fill: #fff; text-anchor: middle; }
  .c-tip { pointer-events: none; } .c-tip rect { fill: #0c1c30; stroke: #a9c8ff66; } .c-tip text { text-anchor: middle; font-size: 12.5px; fill: #fff; } .c-tip .c-tipn { font-weight: 700; } .c-tip .c-tips { font-size: 11.5px; fill: #ffcb6b; } .c-lead { display: grid; gap: 2px; margin: 4px 0 6px; font-size: 13.5px; color: #bccbe6; } .c-lead b { font-weight: 600; } .c-count { cursor: pointer; } .c-count text { font: 440 18px Newsreader, serif; text-anchor: middle; } .c-num { font-size: 34px; } .c-empty { font: italic 440 20px Newsreader, serif; fill: #bccbe6; text-anchor: middle; }
  .c-ray { cursor: pointer; transition: opacity .2s; } .c-who { font-weight: 600; } .c-both { font-family: Newsreader, serif; font-weight: 500; letter-spacing: -.005em; }
  .c-shoot { animation: shoot .75s var(--at) cubic-bezier(.2, .7, .2, 1) backwards; } @keyframes shoot { from { transform: scaleX(0); } } .c-late { animation: late .4s var(--at) backwards; } @keyframes late { from { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .c-stage :global(*) { animation: none !important; transition: none !important; } }
</style>
