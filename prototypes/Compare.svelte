<script>
  // Throwaway: Compare, in the language of Home 3. Two star charts overlap: each star is an investor, and those who backed both companies stand where the charts meet.
  import { chartData } from './chart-data.js'
  let { atlas, evidence } = $props()
  const W = 1440, H = 900, CY = 438, R = 318, MID = 925, OFF = 145, ROSE = '#ff8fb0', BLUE = '#86b8ff', GOLD = '#ffcb6b'
  const data = chartData(atlas, evidence), { companies } = data, CX = { a: MID - OFF, b: MID + OFF }, TONE = { a: ROSE, both: GOLD, b: BLUE }
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`, chord = (y) => Math.sqrt(Math.max(0, R * R - (y - CY) ** 2))
  // Drops "Venture Partners" and the like, unless what is left says too little.
  const TAIL = [' Venture Partners', ' Capital Partners', ' Capital Management', ' Investment Group', ' Investment Management', ' Partners', ' Management', ' Group']
  const short = (n) => { if (n.length < 17 || n.startsWith('The ')) return n; const t = TAIL.find((x) => n.endsWith(x) && n.length - x.length > 4); return t ? n.slice(0, -t.length) : n }

  // Where a group may stand at a given height: the overlap, or what is left of either circle.
  const SPAN = { both: (y) => [CX.b - chord(y), CX.a + chord(y)], a: (y) => [CX.a - chord(y), Math.min(CX.a + chord(y), chord(y) > OFF ? CX.b - chord(y) : 1e4)], b: (y) => [Math.max(CX.b - chord(y), chord(y) > OFF ? CX.a + chord(y) : 0), CX.b + chord(y)] }
  let widths = $state.raw(new Map())
  const wide = (t) => { const known = widths; if (!known.has(t)) { const x = document.createElement('canvas').getContext('2d'); x.font = "600 13px 'Libre Franklin', Arial, sans-serif"; known.set(t, x.measureText(t).width) } return known.get(t) }
  document.fonts.load("600 13px 'Libre Franklin'").then(() => document.fonts.ready).then(() => (widths = new Map()))

  // Stars keep to the middle of their area and names point outwards, so the lines between the stars run clear of the names.
  function lay(list, side) {
    const items = list.map((c, i) => ({ c, side, name: short(c.name), size: 2 + Math.sqrt(c.backs.size) * 1.15, turn: Math.sin(i * 12.9898 + c.name.length * 7.13) })).map((s) => ({ ...s, w: wide(s.name) + s.size + 9 }))
    const attempt = (gap, pairs) => {
      const rows = [], tall = side === 'both' ? Math.sqrt(R * R - OFF * OFF) - 26 : R - 24, left = [...items], out = [], n = Math.floor(tall / gap), odd = pairs ? 0 : (list.length + 1) % 2
      for (let k = -n; k <= n; k++) { const y = CY + (k + odd / 2) * gap; if (Math.abs(y - CY) <= tall) rows.push(y) }
      for (const y of rows.sort((p, q) => Math.abs(p - CY) - Math.abs(q - CY))) {
        if (!left.length) break
        const [x0, x1] = [Math.max(...[-8, 8].map((d) => SPAN[side](y + d)[0])) + 13, Math.min(...[-8, 8].map((d) => SPAN[side](y + d)[1])) - 13], room = x1 - x0, i = left.findIndex((s) => s.w + s.size * 2 <= room); if (i < 0) continue
        const [s] = left.splice(i, 1), j = pairs ? left.findIndex((t) => t.w + s.w + t.size * 2 + s.size * 2 + 16 <= room) : -1, t = j < 0 ? null : left.splice(j, 1)[0], mid = (x0 + x1) / 2
        if (t) { const spare = room - s.w - t.w, l = x0 + s.w + spare * (0.3 + 0.08 * s.turn), r = x1 - t.w - spare * (0.3 + 0.08 * t.turn); out.push({ ...s, x: l, y, dir: -1 }, { ...t, x: r, y: y + gap * 0.16 * t.turn, dir: 1 }) }
        else { const dir = Math.round((y - CY) / gap + 100) % 2 ? 1 : -1, want = mid + dir * -(s.w / 2 - 18) + dir * 26 * s.turn; out.push({ ...s, y, dir, x: dir < 0 ? Math.min(x1 - s.size, Math.max(x0 + s.w, want)) : Math.max(x0 + s.size, Math.min(x1 - s.w, want)) }) }
      }
      return { out, left }
    }
    let best
    for (const [pairs, most, least] of [[false, 78, 44], [true, 74, 21]]) for (let gap = most; gap >= least; gap--) { best = attempt(gap, pairs); if (!best.left.length) return best.out }
    // Too many to name: the smallest keep a star, and show their name when pointed at.
    return [...best.out, ...best.left.map((s, i) => { const y = CY + ((i + 0.5) / best.left.length - 0.5) * R * 1.5, [x0, x1] = SPAN[side](y); return { ...s, y, x: (x0 + x1) / 2, dir: 1, quiet: true } })]
  }
  // A line that would run through a name, or out of its own area, takes another way round. In the outer areas, where lines are only a hint, it is left out if there is none.
  const box = (s) => (s.dir < 0 ? [s.x - s.w, s.x - s.size - 6] : [s.x + s.size + 6, s.x + s.w])
  const leaves = (p, q) => { for (let t = 0; t <= 1; t += 0.05) { const x = p.x + (q.x - p.x) * t, [l, r] = SPAN[p.side](p.y + (q.y - p.y) * t); if (x < l || x > r) return true } return false }
  const crosses = (p, q, all) => leaves(p, q) || all.some((s) => { const [l, r] = box(s); for (let t = 0; t <= 1; t += 0.02) { const x = p.x + (q.x - p.x) * t; if (x > l && x < r && Math.abs(p.y + (q.y - p.y) * t - s.y) < 7) return true } return false })
  function figure(stars, keep) {
    if (stars.length < 2) return []
    const seen = new Map(), way = (p, q) => { const k = p.c.id < q.c.id ? `${p.c.id}|${q.c.id}` : `${q.c.id}|${p.c.id}`; if (!seen.has(k)) seen.set(k, crosses(p, q, stars) ? 1e4 : 0); return seen.get(k) }
    const left = stars.slice(1), done = [{ s: stars[0], at: 0 }], out = []
    while (left.length) { let best = null; for (const p of done) for (const s of left) { const d = Math.hypot(p.s.x - s.x, p.s.y - s.y), cost = d + way(p.s, s); if (!best || cost < best.cost) best = { p, s, d, cost } } if (keep || best.cost < 190) out.push({ a: best.p.s, b: best.s, from: best.p.at, d: best.d }); done.push({ s: best.s, at: best.p.at + best.d }); left.splice(left.indexOf(best.s), 1) }
    const far = Math.max(...done.map((p) => p.at)); return out.map((l) => ({ ...l, from: l.from / far, d: l.d / far }))
  }

  const asked = new URLSearchParams(location.search), get = (id, or) => companies.find((c) => c.id === id) ?? companies.find((c) => c.id === or)
  let a = $state.raw(get(asked.get('a'), 'openai')), b = $state.raw(get(asked.get('b'), 'anthropic')), group = $state('both'), groupPeek = $state(null), open = $state.raw(null), hot = $state.raw(null), inside = $state(false)
  let picking = $state(null), typed = $state(''), at = $state(0), w = $state(innerWidth), h = $state(innerHeight), panel = $state()
  if (a === b) b = companies.find((c) => c !== a)
  const order = (l) => l.sort((p, q) => q.backs.size - p.backs.size || p.name.localeCompare(q.name))
  const groups = $derived({ a: order([...a.by.keys()].filter((i) => !b.by.has(i))), both: order([...a.by.keys()].filter((i) => b.by.has(i))), b: order([...b.by.keys()].filter((i) => !a.by.has(i))) })
  const stars = $derived(['a', 'both', 'b'].flatMap((g) => lay(groups[g], g))), lines = $derived(['a', 'both', 'b'].map((g) => ({ g, all: figure(stars.filter((s) => s.side === g && !s.quiet), g === 'both') })))
  // As on Home 3: while the mouse is on the panel, pointing lights the chart but never swaps the list under the mouse.
  const now = $derived(hot ?? open), told = $derived(inside ? open : now), lit = $derived(now ? null : groupPeek), fit = $derived(Math.min(w / W, h / H))
  const says = $derived({ a: `back only ${a.name}`, both: 'back both', b: `back only ${b.name}` })
  function choose(x, y) { a = x; b = y; group = 'both'; open = hot = groupPeek = null; const q = new URLSearchParams(location.search); q.set('a', x.id); q.set('b', y.id); history.replaceState(null, '', `?${q}`) }
  function pick(g) { group = g; open = null; groupPeek = null }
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
  const top = CY - Math.sqrt(R * R - OFF * OFF), low = CY + Math.sqrt(R * R - OFF * OFF), LENS = `M${MID} ${top}A${R} ${R} 0 0 1 ${MID} ${low}A${R} ${R} 0 0 1 ${MID} ${top}Z`
  const moon = (s) => `M${MID} ${top}A${R} ${R} 0 1 ${s === 'a' ? 0 : 1} ${MID} ${low}A${R} ${R} 0 0 ${s === 'a' ? 1 : 0} ${MID} ${top}Z`
  const arc = (s) => { const r = R + 15, p = (q) => `${CX[s] + Math.cos(q) * r} ${CY + Math.sin(q) * r}`; return s === 'a' ? `M${p(-3.0)}A${r} ${r} 0 0 1 ${p(-1.28)}` : `M${p(-1.86)}A${r} ${r} 0 0 1 ${p(-0.14)}` }
  const dust = Array.from({ length: 280 }, (_, i) => [((Math.sin(i * 91.7) * 43758.5) % 1 + 1) % 1, ((Math.sin(i * 37.3 + 5) * 24634.6) % 1 + 1) % 1, ((Math.sin(i * 12.1 + 9) * 9631.4) % 1 + 1) % 1])
  window.compare = { data, groups: () => groups, stars: () => stars, choose: (x, y) => choose(get(x), get(y)), pairs: () => PAIRS.map((p) => [p.x.id, p.y.id]) }
</script>

<svelte:window bind:innerWidth={w} bind:innerHeight={h} onkeydown={(e) => { if (e.key === 'Escape') open = null }} />

{#snippet picker(side, me)}<div class="c-pick" style:--c={TONE[side]}>
  <input value={picking === side ? typed : me.name} placeholder={me.name} onfocus={() => { picking = side; typed = ''; at = 0 }} onblur={() => { if (picking === side) picking = null }} oninput={(e) => { typed = e.currentTarget.value; at = 0 }} onkeydown={typing} role="combobox" aria-label={side === 'a' ? 'First company' : 'Second company'} aria-expanded={picking === side} aria-controls="c-found-{side}" aria-activedescendant={picking === side && found[at] ? `c-${side}${at}` : undefined} />
  {#if picking === side}<ul id="c-found-{side}" role="listbox" class={side}>{#each found as x, i (x.c.id)}<li id="c-{side}{i}" role="option" aria-selected={i === at} onpointerdown={(e) => { e.preventDefault(); take(x) }} onpointerenter={() => (at = i)}><span>{x.c.name}</span><small>{x.n ? `${x.n} shared` : 'none shared'}</small></li>{:else}<li class="c-none">No company by that name on record</li>{/each}</ul>{/if}</div>{/snippet}
{#snippet proof(tie, c)}<h3 style:color={c}>{tie.b.name}</h3>{#if tie.caveat}<em>{tie.caveat}</em>{/if}{#each best(tie.records) as r}{#if r.quote}<blockquote>“{r.quote}”</blockquote>{:else}<p class="c-ours">Our note: {r.note}{r.year && !r.note.includes(r.year) ? ` (${r.year})` : ''}</p>{/if}<p class="c-src">{#each data.sourceOf(r) as q, i}{i ? ' · ' : ''}<a href={q.url} target="_blank" rel="noreferrer">{q.name}</a>{q.date ? `, ${q.date}` : ''}{/each}</p>{/each}{/snippet}

<div class="c-sky"><svg width="100%" height="100%" aria-hidden="true">{#each dust as [x, y, z]}<circle cx="{x * 100}%" cy="{y * 100}%" r={z > 0.93 ? 1.2 : 0.6} fill="#d6e4ff" opacity={0.08 + z * z * 0.4} />{/each}</svg></div>
<main class="c-stage" style:transform="translate(-50%, -50%) scale({fit})">
  <svg class="c-chart" viewBox="0 0 {W} {H}" width={W} height={H} role="img" aria-label="{count(groups.both.length, 'investor backs', 'investors back')} both {a.name} and {b.name}. {groups.a.length} only {a.name}, {groups.b.length} only {b.name}.">
    <defs>{#each ['a', 'b'] as s}<radialGradient id="c-w{s}" gradientUnits="userSpaceOnUse" cx={CX[s]} cy={CY} r={R}><stop offset=".25" stop-color={TONE[s]} stop-opacity=".03" /><stop offset="1" stop-color={TONE[s]} stop-opacity=".2" /></radialGradient><path id="c-p{s}" d={arc(s)} />{/each}
      <radialGradient id="c-lens" gradientUnits="userSpaceOnUse" cx={MID} cy={CY} r="290"><stop stop-color={GOLD} stop-opacity=".17" /><stop offset="1" stop-color={GOLD} stop-opacity=".05" /></radialGradient>
      {#each Object.entries(TONE) as [g, c]}<radialGradient id="c-g{g}"><stop stop-color="#fff" /><stop offset=".22" stop-color={c} stop-opacity=".7" /><stop offset="1" stop-color={c} stop-opacity="0" /></radialGradient>{/each}</defs>
    {#each ['a', 'b'] as s}<path class="c-area" d={moon(s)} fill="url(#c-w{s})" opacity={lit && lit !== s ? 0.3 : 1} />{/each}
    <path class="c-area" d={LENS} fill="#0b1626" /><path class="c-area" d={LENS} fill="url(#c-lens)" opacity={lit && lit !== 'both' ? 0.3 : 1} />
    {#each ['a', 'b'] as s}<circle cx={CX[s]} cy={CY} r={R} fill="none" stroke={TONE[s]} stroke-width="2.5" opacity={lit && lit !== s && lit !== 'both' ? 0.35 : 1} />
      <g class="c-dial" style:transform-origin="{CX[s]}px {CY}px">{#each Array(180) as _, i}{@const q = (i / 180) * 6.2832}{@const r = R - (i % 15 ? 11 : 17)}<line x1={CX[s] + Math.cos(q) * (R - 7)} y1={CY + Math.sin(q) * (R - 7)} x2={CX[s] + Math.cos(q) * r} y2={CY + Math.sin(q) * r} stroke={TONE[s]} opacity=".25" />{/each}</g>
      <text class="c-name" fill={TONE[s]}><textPath href="#c-p{s}" startOffset="50%">{s === 'a' ? a.name : b.name}</textPath></text>{/each}

    {#key a.id + b.id}
      {#each lines as f}<g class="c-fade" opacity={(lit && lit !== f.g) || now ? 0.25 : 1}>{#each f.all as l}<line class="c-line" style:--at="{l.from * 1000 + (f.g === 'both' ? 250 : 0)}ms" style:--for="{Math.max(110, l.d * 1000)}ms" x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} pathLength="1" stroke={TONE[f.g]} stroke-width={f.g === 'both' ? 1.6 : 1} opacity={f.g === 'both' ? 1 : 0.38} />{/each}</g>{/each}
      {#each stars as s, i (s.c.id)}{@const on = now ? s.c === now : lit ? lit === s.side : true}
        <!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
        <g class="c-star" data-id={s.c.id} opacity={on ? 1 : 0.32} onpointerenter={() => (hot = s.c)} onpointerleave={() => (hot = null)} onclick={() => { open = s.c; group = s.side }}>
          <rect x={s.dir < 0 && !s.quiet ? s.x - s.w : s.x - 11} y={s.y - 11} width={s.quiet ? 22 : s.w + 11} height="22" fill="transparent" />
          <circle class="c-pop" style:--at="{120 + i * 14}ms" style:transform-origin="{s.x}px {s.y}px" cx={s.x} cy={s.y} r={s.size * 3 + 3} fill="url(#c-g{s.side})" />
          <circle cx={s.x} cy={s.y} r={s.size * 0.75} fill="#fff" />{#if s.c === now}<circle class="c-ring" cx={s.x} cy={s.y} r={s.size * 2 + 5} />{/if}
          {#if !s.quiet || s.c === now}<text class={['c-who', s.side === 'both' && 'c-gold']} x={s.x + s.dir * (s.size + 8)} y={s.y + 4.5} text-anchor={s.dir < 0 ? 'end' : 'start'}>{s.name}</text>{/if}</g>{/each}
    {/key}
    {#if !groups.both.length}<text class="c-empty" x={MID} y={CY - 6}>No shared</text><text class="c-empty" x={MID} y={CY + 20}>investor on record</text>{/if}
    {#each [['a', CX.a - 150], ['both', MID], ['b', CX.b + 150]] as [g, x]}<!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
      <g class="c-count" onclick={() => pick(g)} onpointerenter={() => (groupPeek = g)} onpointerleave={() => (groupPeek = null)}><rect x={x - 100} y="758" width="200" height="44" fill="transparent" /><text {x} y="792" fill={TONE[g]}><tspan class="c-num">{groups[g].length}</tspan> {g === 'both' ? 'both' : `only ${g === 'a' ? a.name : b.name}`}</text></g>{/each}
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
      <div class="c-split">{#each ['a', 'both', 'b'] as g}{#if groups[g].length}<button style:flex={groups[g].length} style:background={TONE[g]} aria-pressed={group === g} aria-label="{groups[g].length} {says[g]}" onclick={() => pick(g)} onpointerenter={() => (groupPeek = g)} onpointerleave={() => (groupPeek = null)}></button>{/if}{/each}</div>
      <p class="c-key"><span>Investor</span><span>AI companies backed</span></p>
      <ul class="c-list" bind:this={panel}>{#each groups[group] as i (i.id)}<li><button class="c-row" onclick={() => { open = i; hot = null }} onpointerenter={() => (hot = i)} onpointerleave={() => (hot = null)}><i style:background={TONE[group]}></i><span>{i.name}</span><small>{i.backs.size}</small></button></li>{:else}<li class="c-none">Nobody on record</li>{/each}</ul>
    {/if}
  </div>
  <p class="c-note">A bigger star backs more AI companies. Pick any two of {companies.length} companies.</p>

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
  .c-name { font: italic 480 27px Newsreader, serif; text-anchor: middle; } .c-count { cursor: pointer; } .c-count text { font: 440 18px Newsreader, serif; text-anchor: middle; } .c-num { font-size: 34px; } .c-empty { font: italic 440 20px Newsreader, serif; fill: #bccbe6; text-anchor: middle; }
  .c-star { cursor: pointer; transition: opacity .2s; } .c-who { font-size: 13px; font-weight: 500; fill: #e6edfa; paint-order: stroke; stroke: #06101dcc; stroke-width: 3.5px; stroke-linejoin: round; } .c-gold { font-weight: 600; fill: #fff; } .c-ring { fill: none; stroke: #fff; stroke-width: 1.4; } .c-fade, .c-area { transition: opacity .25s; }
  .c-line { stroke-dasharray: 1; stroke-linecap: round; animation: draw var(--for) var(--at) linear backwards; } @keyframes draw { from { stroke-dashoffset: 1; } } .c-pop { animation: pop .5s var(--at) ease-out backwards; } @keyframes pop { from { transform: scale(.2); opacity: 0; } 60% { transform: scale(1.4); } } .c-dial { animation: turn 260s linear infinite; } @keyframes turn { to { transform: rotate(1turn); } }
  @media (prefers-reduced-motion: reduce) { .c-stage :global(*) { animation: none !important; transition: none !important; } }
</style>
