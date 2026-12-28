<script>
  import { untrack } from 'svelte'
  // Home: one star chart where every backed company has a fixed place. An investor is a gold star, and its figure joins the companies it backs.
  import Stage from './Stage.svelte'
  import Mark from './Mark.svelte'
  import { MARKS } from './marks.js'
  import Records from './Records.svelte'
  import { CX, CY, R, chartOf, polar, say, tone } from './chart.js'
  import { RELATED, starData } from './data.js'
  import { GOLD, ROSE, BLUE, count, short, spark, wide } from './draw.svelte.js'
  import { PAGES, SITE } from '../lib/brand.ts'
  import { flows, pointed } from './view.svelte.js'
  let { atlas, evidence, query } = $props()
  const ICE = '#8fdcff', calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  // svelte-ignore state_referenced_locally
  const data = starData(atlas, evidence), { investors } = data, { stars, slices, ORDER, figure, sign } = chartOf(data)
  // On a narrow window the chart is drawn small, so its words are larger.
  const flow = $derived(flows()), big = $derived(flow ? 1.8 : 1)

  // --- State: what is chosen stays; what is pointed at only shows for as long as you point ---
  // The address may name an investor: #/?investor=nvidia.
  // svelte-ignore state_referenced_locally
  const asked = investors.find((c) => c.id === query.investor), PER = 10, pages = Math.ceil(investors.length / PER)
  let main = $state.raw(figure(asked ?? investors[0])), mate = $state.raw(null), peek = $state.raw(null), open = $state.raw(null), star = $state.raw(null), kind = $state(null), kindPeek = $state(null)
  let playing = $state(!calm && !asked), tick = $state(0), page = $state(asked ? Math.floor(investors.indexOf(asked) / 10) : 0), read = $state(null), typed = $state(''), at = $state(0), finding = $state(false), inside = $state(false), input = $state(), panel = $state()
  function show(me, keep = false) { const f = figure(me); if (!keep) { playing = false; page = Math.floor(investors.indexOf(me) / PER) } open = star = kind = kindPeek = peek = null; if (mate === f || keep) mate = null; if (f !== main) { main = f; tick++ } }
  // What a visitor chooses goes into the address, so that Back returns to the one before. The tour leaves the address alone.
  function choose(me) { show(me); const to = `#/?investor=${me.id}`; if (location.hash !== to) location.hash = to }
  let was = asked?.id
  $effect(() => { const id = query.investor; if (id === was) return; was = id; const me = investors.find((c) => c.id === id) ?? investors[0]; untrack(() => { if (me !== main.me) show(me) }) })
  function look(s) { playing = false; open = s; star = null; kindPeek = null; read = s.by.has(main.me) ? main.id : null }
  const step = (d) => choose(investors[(investors.indexOf(main.me) + d + investors.length) % investors.length])
  function back() { if (open) open = null; else if (kind) kind = null; else mate = null }
  $effect(() => { if (!playing || inside) return; const t = setInterval(() => show(investors[(investors.indexOf(main.me) + 1) % PER], true), 7000); return () => clearInterval(t) })
  const other = $derived(peek ?? mate), now = $derived(star ?? open), area = $derived(now ? null : (kindPeek ?? kind))
  // While the mouse is on the panel, pointing lights the chart but never swaps what is under the mouse.
  const told = $derived(inside ? open : now), toldArea = $derived(told ? null : kind)
  const both = $derived(other ? [...main.has.keys()].filter((s) => other.has.has(s)).sort((a, b) => b.by.size - a.by.size) : [])
  const tally = $derived(ORDER.map((g) => ({ g, n: [...main.has.keys()].filter((s) => s.g === g).length })).sort((a, b) => b.n - a.n))
  const inArea = $derived(toldArea ? stars.filter((s) => s.g === toldArea).sort((p, q) => main.has.has(q) - main.has.has(p) || q.by.size - p.by.size) : [])
  const backers = $derived(told ? [...told.by.values()].sort((x, y) => (y.a === main.me) - (x.a === main.me) || y.a.backs.size - x.a.backs.size || x.a.name.localeCompare(y.a.name)) : [])
  const plates = $derived(investors.slice(page * PER, page * PER + PER).map(figure)), get = (id) => stars.find((s) => s.id === id), pairN = [...get('openai').by.keys()].filter((i) => get('anthropic').by.has(i)).length
  $effect(() => { void told; void toldArea; panel?.scrollTo(0, 0) })

  // --- Search ---
  const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '')
  const found = $derived.by(() => { const q = plain(typed).trim(); if (!q) return []; const rank = (c) => { const n = plain(c.full); return n.startsWith(q) ? 0 : n.includes(` ${q}`) ? 1 : n.includes(q) ? 2 : 9 }
    return [...investors.map((c) => ({ c, role: 'investor', n: c.backs.size })), ...stars.map((c) => ({ c, role: 'company', n: c.by.size }))].map((x) => ({ ...x, k: rank(x.c) })).filter((x) => x.k < 9).sort((a, b) => a.k - b.k || b.n - a.n).slice(0, 8) })
  function take(x) { if (!x) return; typed = ''; finding = false; input?.blur(); if (x.role === 'investor') choose(x.c); else { kind = null; look(x.c) } }
  function typing(e) { if (e.key === 'ArrowDown') { at = Math.min(at + 1, found.length - 1); e.preventDefault() } else if (e.key === 'ArrowUp') { at = Math.max(at - 1, 0); e.preventDefault() } else if (e.key === 'Enter') take(found[at]); else if (e.key === 'Escape') { typed = ''; input.blur() } e.stopPropagation() }
  function keys(e) { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'Escape') back(); else if (e.key === '/') { e.preventDefault(); input?.focus() } }

  // --- Names beside the stars, off the lines, the other stars and each other ---
  const names = $derived.by(() => {
    const drawn = area ? [] : [...main.lines, ...(other?.lines ?? [])], base = area ? stars.filter((s) => s.g === area) : other ? both : [...main.has.keys()], shown = [...base].sort((a, b) => b.by.size - a.by.size), taken = [], out = [], hubs = area ? [] : [main, ...(other ? [other] : [])]
    for (const f of hubs) { const { b } = sign(f, big); taken.push([b[0] - 4, b[1] - 5, b[2] + 4, b[3] + 5], [f.hub.x - 19, f.hub.y - 19, f.hub.x + 19, f.hub.y + 19]) }
    if (now && !shown.includes(now)) shown.push(now)
    const round = area ? base : other ? [...main.has.keys(), ...other.has.keys()] : base
    for (const s of shown) {
      const px = (s.by.size > 9 ? 18 : 16) * big, m = wide(s.name, px, 470), tall = 17 * big; let best = null
      for (const gap of [s.size + 7, s.size + 14, s.size + 24, s.size + 36]) for (let i = 0; i < 24; i++) {
        const a = (i / 24) * 6.283, x = s.x + Math.cos(a) * (gap + m / 2), y = s.y + Math.sin(a) * (gap + tall / 2), b = [x - m / 2 - 3, y - tall / 2, x + m / 2 + 3, y + tall / 2]
        if (Math.hypot(Math.max(Math.abs(b[0] - CX), Math.abs(b[2] - CX)), y - CY) > R - 6) continue
        let c = (gap - s.size) * 0.4 + Math.abs(Math.sin(a)) * 3; for (const o of taken) if (b[0] < o[2] && o[0] < b[2] && b[1] < o[3] && o[1] < b[3]) c += 200
        for (const l of drawn) for (let t = 0; t <= 1; t += 0.04) { const px = l.a.x + (l.b.x - l.a.x) * t, py = l.a.y + (l.b.y - l.a.y) * t; if (px > b[0] && px < b[2] && py > b[1] && py < b[3]) c += 5 }
        for (const o of round) if (o !== s && o.x > b[0] - 4 && o.x < b[2] + 4 && o.y > b[1] - 4 && o.y < b[3] + 4) c += 90
        // A name should be nearest to its own star.
        const off = (o) => Math.hypot(Math.max(b[0] - o.x, 0, o.x - b[2]), Math.max(b[1] - o.y, 0, o.y - b[3])), mine = off(s); for (const o of round) if (o !== s && off(o) < mine + 3) c += 16
        if (!best || c < best.c) best = { c, s, x, y, b, px }
      }
      if (best && (best.c < 200 || s === now)) { taken.push(best.b); out.push(best) }
    }
    return out
  })
  const RIM = R + 16, arc = (a, b, r, turn = 1) => { const [x0, y0] = polar(a, r), [x1, y1] = polar(b, r); return `M${x0} ${y0}A${r} ${r} 0 ${Math.abs(b - a) > Math.PI ? 1 : 0} ${turn} ${x1} ${y1}` }
  const slice = (k) => { const flip = Math.sin((k.a + k.b) / 2) > 0.1; return flip ? arc(k.b + 0.25, k.a - 0.25, RIM + 26, 0) : arc(k.a - 0.25, k.b + 0.25, RIM + 13) }
  const wedge = (k) => { const [x0, y0] = polar(k.a - 0.02, R), [x1, y1] = polar(k.b + 0.02, R); return `M${CX} ${CY}L${x0} ${y0}A${R} ${R} 0 ${k.b - k.a > Math.PI ? 1 : 0} 1 ${x1} ${y1}Z` }
  const ticks = Array.from({ length: 240 }, (_, i) => { const a = (i / 240) * 6.2832, [x0, y0] = polar(a, R), [x1, y1] = polar(a, R + (i % 20 === 0 ? 11 : i % 5 === 0 ? 8 : 5)); return `M${x0} ${y0}L${x1} ${y1}` }).join('')
  // A finger is wider than a star: on a small chart a tap opens the nearest one.
  function near(e) { if (!flow || e.target.closest('.h-kind, .h-star')) return; const box = e.currentTarget, m = box.getScreenCTM(), x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d, s = stars.reduce((p, q) => (Math.hypot(q.x - x, q.y - y) < Math.hypot(p.x - x, p.y - y) ? q : p)); if (Math.hypot(s.x - x, s.y - y) < 44) look(s) }
  const press = (fn) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn() } }
  const cross = (f) => f.lines.reduce((m, l, i) => m + f.lines.slice(i + 1).filter((o) => { const side = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); return ![l.a, l.b].some((s) => s === o.a || s === o.b) && side(l.a, l.b, o.a) * side(l.a, l.b, o.b) < 0 && side(o.a, o.b, l.a) * side(o.a, o.b, l.b) < 0 }).length, 0)
  if (import.meta.env.DEV) window.chart = { data, investors, stars, main: () => main.name, show: (i) => show(investors[i]), playing: () => playing, hubs: () => { const h = investors.slice(0, 40).map((i) => figure(i).hub); return Math.min(...h.flatMap((p, i) => h.slice(i + 1).map((q) => Math.hypot(p.x - q.x, p.y - q.y)))) }, crossings: () => investors.map(figure).reduce((n, f) => n + cross(f), 0) }
</script>

<svelte:window onkeydown={keys} />

{#snippet lines(f, c, id)}<defs>{#each f.lines as l, i}{#if c || l.a.hub || l.a.g !== l.b.g}<!-- one colour -->{:else}<linearGradient id="h-{id}{i}" gradientUnits="userSpaceOnUse" x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y}><stop stop-color={tone(l.a.g)} /><stop offset=".5" stop-color="#ffd9c4" /><stop offset="1" stop-color={tone(l.b.g)} /></linearGradient>{/if}{/each}</defs>
  {#each f.lines as l, i (id + l.a.id + l.b.id)}{@const ink = c ?? (l.a.hub || l.a.g !== l.b.g ? GOLD : `url(#h-${id}${i})`)}<g class="h-line" style:--at="{l.from * 1100}ms" style:--for="{Math.max(120, l.d * 1100)}ms"><line x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} stroke={ink} stroke-width="8" opacity=".1" pathLength="1" /><line x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} stroke={ink} stroke-width="4" opacity=".18" pathLength="1" /><line x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} stroke={ink} stroke-width="1.7" pathLength="1" /></g>{/each}{/snippet}
{#snippet hub(f, c)}{@const at = sign(f, big)}<g class="h-hub"><circle cx={f.hub.x} cy={f.hub.y} r="46" fill="url(#h-hub{c})" /><circle cx={f.hub.x} cy={f.hub.y} r="19" fill="none" stroke={c ? ICE : GOLD} opacity=".55" /><circle cx={f.hub.x} cy={f.hub.y} r="24" fill="none" stroke={c ? ICE : GOLD} stroke-dasharray="1 4" opacity=".6" /><circle cx={f.hub.x} cy={f.hub.y} r="6.5" fill="#fffaf0" /><path d={spark(f.hub.x, f.hub.y, 25, 0.08)} fill="#fffaf0" opacity=".9" /><text x={at.x} y={at.y + 7 * big} style:font-size="{21 * big}px" fill={c ? ICE : GOLD}>{short(f.name)}</text></g>{/snippet}
{#snippet cut()}<button class="k-x" onclick={back} aria-label="Close"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="1.4" /></svg></button>{/snippet}
{#snippet company(s, mark)}<li><button class="h-row" onclick={() => look(s)} onpointerenter={pointed(() => (star = s))} onpointerleave={() => (star = null)}><i style:--c={tone(s.g)}></i><span class={[mark && 'h-gold']}>{s.name}</span><small>{s.by.size}</small></button></li>{/snippet}

<Stage haze={1} page="home">
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <svg class="h-chart" viewBox={flow ? `${CX - R - 46} ${CY - R - 48} ${2 * R + 92} ${2 * R + 96}` : '0 0 1600 900'} width={flow ? null : 1600} height={flow ? null : 900} role="group" onclick={near} aria-label="Star chart of {stars.length} AI companies. {main.name} backs {main.n}.">
    <defs>{#each ORDER as g, i}<radialGradient id="h-g{i}"><stop stop-color="#fff" /><stop offset=".16" stop-color={tone(g)} stop-opacity=".85" /><stop offset=".45" stop-color={tone(g)} stop-opacity=".25" /><stop offset="1" stop-color={tone(g)} stop-opacity="0" /></radialGradient><radialGradient id="h-w{i}" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={R}><stop offset=".3" stop-color={tone(g)} stop-opacity="0" /><stop offset="1" stop-color={tone(g)} stop-opacity=".055" /></radialGradient><path id="h-p{i}" d={slice(slices[i])} />{/each}
      {#each [[false, '#ffc94a'], [true, '#5fc8ff']] as [k, c]}<radialGradient id="h-hub{k}"><stop stop-color="#fff" /><stop offset=".15" stop-color={c} stop-opacity=".9" /><stop offset=".42" stop-color={c} stop-opacity=".28" /><stop offset="1" stop-color={c} stop-opacity="0" /></radialGradient>{/each}
      <linearGradient id="h-rule"><stop stop-color="#f1cd8a" stop-opacity="0" /><stop offset=".5" stop-color="#f1cd8a" /><stop offset="1" stop-color="#f1cd8a" stop-opacity="0" /></linearGradient><linearGradient id="h-side" x2="0" y2="1"><stop stop-color="#e9c98a" stop-opacity=".5" /><stop offset=".8" stop-color="#e9c98a" stop-opacity=".35" /><stop offset="1" stop-color="#e9c98a" stop-opacity="0" /></linearGradient><radialGradient id="h-disc" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={R}><stop stop-color="#0a1526" stop-opacity=".55" /><stop offset="1" stop-color="#03060c" stop-opacity=".5" /></radialGradient></defs>

{#if !flow}
    <g class="h-frame"><path d="M42 48H1558" /><path d="M12 30V870Q12 888 30 888H1570Q1588 888 1588 870V30Q1588 12 1570 12H30Q12 12 12 30Z" opacity=".45" />{#each [[12, 12, 1, 1], [1588, 12, -1, 1], [12, 888, 1, -1], [1588, 888, -1, -1]] as [x, y, u, v]}<path d="M{x} {y + 26 * v}Q{x + 26 * u} {y + 26 * v} {x + 26 * u} {y}" opacity=".7" /><circle cx={x + 9 * u} cy={y + 9 * v} r="1.6" fill="#f1cd8a" />{/each}</g>
    {#each [42, 1558] as x}<path d={spark(x, 48, 13, 0.1)} fill="#fff0cf" />{/each}
    <rect x="410" y="127" width="752" height="1.2" fill="url(#h-rule)" /><g class="h-frame"><circle cx={CX} cy="127.6" r="6" fill="#060b14" /></g><path d="M{CX} 108l1.3 13h-2.6zM{CX} 148l1.3-14h-2.6zM{CX - 28} 127.6l20-1.3v2.6zM{CX + 28} 127.6l-20-1.3v2.6z" fill="#f1cd8a" />
    <rect x="396" y="176" width="1" height="620" fill="url(#h-side)" /><rect x="1206" y="176" width="1" height="620" fill="url(#h-side)" />{/if}

    <circle cx={CX} cy={CY} r={R} fill="url(#h-disc)" />
    {#each slices as k, i}<g class="h-kind" role="button" tabindex="0" aria-label={say(k.g)} opacity={area && area !== k.g ? 0.35 : 1} onclick={() => { playing = false; open = null; kind = kind === k.g ? null : k.g }} onkeydown={press(() => { playing = false; open = null; kind = kind === k.g ? null : k.g })}><path d={wedge(k)} fill="url(#h-w{i})" style:pointer-events="none" /><path d={arc(k.a, k.b, RIM)} fill="none" stroke={tone(k.g)} stroke-width="8" opacity=".14" stroke-linecap="round" /><path d={arc(k.a, k.b, RIM)} fill="none" stroke={tone(k.g)} stroke-width={area === k.g ? 4.5 : 2.4} stroke-linecap="round" /><path class="h-grip" d={arc(k.a, k.b, RIM + 14)} role="presentation" onpointerenter={pointed(() => (kindPeek = k.g))} onpointerleave={() => (kindPeek = null)} /><text fill={tone(k.g)}><textPath href="#h-p{i}" startOffset="50%">{say(k.g)}</textPath></text></g>
      {@const [sx, sy] = polar(k.a - 0.02, R)}<line x1={CX} y1={CY} x2={sx} y2={sy} stroke="#e9c98a" stroke-dasharray="1.5 4" opacity=".3" />{/each}
    {#each [0.32, 0.62, 0.84] as q}<circle cx={CX} cy={CY} r={R * q} fill="none" stroke="#e9c98a" stroke-dasharray="1.5 4" opacity=".34" />{/each}<path d="M{CX - R} {CY}H{CX + R}M{CX} {CY - R}V{CY + R}" stroke="#e9c98a" opacity=".13" /><circle cx={CX} cy={CY} r={R} fill="none" stroke="#f1cd8a" stroke-width="1.1" opacity=".75" />
    <path class="h-dial" style:transform-origin="{CX}px {CY}px" d={ticks} stroke="#f1cd8a" stroke-width=".9" opacity=".6" />

    {#key main.id + tick}<g class="h-fade" opacity={area ? 0.12 : now && !main.has.has(now) ? 0.25 : 1}>{@render lines(main, other ? GOLD : null, 'm')}</g>{/key}
    {#if other && !area}{#key other.id}<g class="h-fade" opacity={now && !other.has.has(now) ? 0.25 : 1}>{@render lines(other, ICE, 'o')}</g>{/key}{/if}
    {#each stars as s (s.id)}{@const mine = main.has.has(s)}{@const its = !!other?.has.has(s)}{@const on = area ? s.g === area : mine || its || s === now}{@const i = ORDER.indexOf(s.g)}
      <g class="h-star" data-id={s.id} role="button" tabindex={on ? 0 : -1} aria-label="{s.name}, {count(s.by.size, 'investor', 'investors')}" onpointerenter={pointed(() => (star = s))} onpointerleave={() => (star = null)} onclick={() => look(s)} onkeydown={press(() => look(s))}>
        {#key on && main.id + tick}<circle class={[on && 'h-pop']} style:--at="{(main.when.get(s) ?? 0) * 1100}ms" style:transform-origin="{s.x}px {s.y}px" cx={s.x} cy={s.y} r={on ? s.size * 3.7 + 6 : s.size * 1.5} fill="url(#h-g{i})" opacity={on ? 1 : area ? 0.15 : 0.42} />{/key}
        <circle cx={s.x} cy={s.y} r={on ? s.size * 0.75 + 0.8 : s.size * 0.4} fill="#fff" opacity={on ? 1 : 0.45} />
        {#if (mine && its && !area) || s === now}<circle class="h-ring" cx={s.x} cy={s.y} r={s.size * 2 + 6} />{/if}<circle cx={s.x} cy={s.y} r="12" fill="transparent" /></g>{/each}
    {#if !area}{#key main.id + tick}{@render hub(main, false)}{/key}{#if other}{@render hub(other, true)}{/if}{/if}
    {#key main.id + tick}<g class="h-names">{#each names as n (n.s.id)}<text x={n.x} y={n.y + 5 * big} style:font-size="{n.px}px" opacity={now && n.s !== now ? 0.4 : 1}>{n.s.name}</text>{/each}</g>{/key}
  </svg>

  {#if !flow}<header class="k-head h-head"><a class="k-brand" href="#/">{SITE}</a><nav class="k-nav" aria-label="Main">{#each PAGES.slice(1) as [to, label] (to)}<a href="#/{to}">{label}</a>{/each}</nav></header>{/if}
  {#if !flow}<div class="h-find"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.5" cy="6.5" r="5" fill="none" stroke="#f1cd8a" stroke-width="1.3" /><path d="M10.4 10.4L15 15" stroke="#f1cd8a" stroke-width="1.3" /></svg><input bind:this={input} bind:value={typed} oninput={() => (at = 0)} onfocus={() => { finding = true; playing = false }} onblur={() => (finding = false)} onkeydown={typing} placeholder="Find an investor or company" aria-label="Find an investor or company" role="combobox" aria-expanded={finding && !!typed} aria-controls="found" aria-activedescendant={found[at] ? `f${at}` : undefined} />
    {#if finding && typed}<ul id="found" role="listbox">{#each found as x, i (x.role + x.c.id)}<li id="f{i}" role="option" aria-selected={i === at} onpointerdown={(e) => { e.preventDefault(); take(x) }} onpointerenter={pointed(() => (at = i))}><span>{x.c.name}</span><small>{x.role === 'investor' ? `backs ${x.n}` : count(x.n, 'investor', 'investors')}</small></li>{:else}<li class="h-none">Nobody by that name on record</li>{/each}</ul>{/if}</div>{/if}
  <h1>Every investor draws its own constellation.</h1>

  <p class="h-lead">Each star is an AI company. The lines join the companies that one investor backs.</p>
  <section class="h-panel" role="group" aria-label="What is chosen" onpointerenter={() => (inside = true)} onpointerleave={() => { inside = false; star = kindPeek = null }} aria-live="polite">
    {#if told}<div class="h-title" style:--c={tone(told.g)}><div class="h-logo">{#if MARKS[told.id]}<Mark id={told.id} size={34} color="var(--c)" />{/if}<h2 style:font-size="{Math.min(38, (38 * 210) / wide(told.name, 38))}px">{told.name}</h2>{#if open}{@render cut()}{/if}</div><p>Backed by {count(told.by.size, 'investor', 'investors')}</p></div><p class="h-facts">{[say(told.g), told.country, told.founded && `founded ${told.founded}`].filter(Boolean).join(' · ')}  · <a class="k-link" href="#/company/{told.id}">Full profile</a></p>
      <ul class="k-scroll" bind:this={panel}>{#each backers as t (t.a.id)}{@const me = open === told && read === t.a.id}<li><button class="h-row" aria-expanded={me} onclick={() => { look(told); read = me ? null : t.a.id }}><span class={[t.a === main.me && 'h-gold']}>{t.a.name}</span><small>{me ? '–' : '+'}</small></button>
        {#if me}<div class="h-proof"><Records tie={t} />{#if t.a !== main.me}<button class="k-link" onclick={() => choose(t.a)}>See {t.a.name}’s constellation</button>{/if}</div>{/if}</li>{/each}</ul>
    {:else if toldArea}<div class="h-title" style:--c={tone(toldArea)}><div class="h-logo"><h2>{say(toldArea)}</h2>{@render cut()}</div><p>{count(inArea.length, 'company', 'companies')}, {inArea.filter((s) => main.has.has(s)).length} backed by {short(main.name)}</p></div><ul class="k-scroll h-gap" bind:this={panel}>{#each inArea as s (s.id)}{@render company(s, main.has.has(s))}{/each}</ul>
    {:else if other}<div class="h-title" style:--c={ICE}><div class="h-logo"><h2 class="h-two"><span style:color={GOLD}>{short(main.name)}</span> and <span style:color={ICE}>{short(other.name)}</span></h2>{#if mate}{@render cut()}{/if}</div><p>{both.length ? `Both back ${count(both.length, 'company', 'companies')}` : 'No shared company on record'}</p></div><ul class="k-scroll h-gap" bind:this={panel}>{#each both as s (s.id)}{@render company(s)}{/each}</ul>
    {:else}<div class="h-title" style:--c={GOLD}><div class="h-logo"><h2 class="h-gold" style:font-size="{Math.min(44, (44 * 276) / wide(main.name, 44))}px">{main.name}</h2></div><p>Backs {count(main.n, 'company', 'companies')}</p></div>
      <div class="h-share">{#each tally.filter((k) => k.n) as k (k.g)}<button style:flex={k.n} style:--c={tone(k.g)} tabindex="-1" aria-hidden="true" onclick={() => (kind = k.g)} onpointerenter={pointed(() => (kindPeek = k.g))} onpointerleave={() => (kindPeek = null)}></button>{/each}</div>
      <ul class="h-tally">{#each tally as k (k.g)}<li><button onclick={() => { playing = false; kind = k.g }} onpointerenter={pointed(() => (kindPeek = k.g))} onpointerleave={() => (kindPeek = null)}><i style:--c={tone(k.g)}></i><em>{say(k.g)}</em><b>{k.n || '—'}</b></button></li>{/each}</ul>
      {#if RELATED[main.id]}<p class="h-apart">Counted apart from {RELATED[main.id]}.</p>{/if}{/if}
  </section>
  <div class="h-tour"><button onclick={() => step(-1)} aria-label="Previous investor"><svg width="10" height="16" viewBox="0 0 10 16"><path d="M8 1L2 8l6 7" fill="none" stroke="currentColor" stroke-width="1.5" /></svg></button><button class="h-play" onclick={() => { playing = !playing; if (playing) { open = mate = kind = null; page = 0 } }}>{playing ? 'Pause the tour' : 'Play the tour'}</button><button onclick={() => step(1)} aria-label="Next investor"><svg width="10" height="16" viewBox="0 0 10 16"><path d="M2 1l6 7-6 7" fill="none" stroke="currentColor" stroke-width="1.5" /></svg></button></div>

  <section class="h-side"><h2>Investors</h2><p>By number of AI companies backed</p>
    <ul>{#each plates as f (f.id)}{@const c = f === main ? GOLD : f === other ? ICE : null}<li class={[c && 'h-on']} style:--c={c ?? 'var(--cream)'} style:opacity={now && !f.has.has(now) ? 0.35 : 1} onpointerenter={pointed(() => { if (f !== main && !flow) peek = f })} onpointerleave={() => (peek = null)}>
      <button class="h-pick" aria-pressed={f === main} aria-label="{f.name}, backs {f.n}" onclick={() => choose(f.me)}><svg viewBox="0 0 48 40" width="48" height="40" aria-hidden="true">{#each f.lines as l}{@const [x1, y1] = f.mini(l.a)}{@const [x2, y2] = f.mini(l.b)}<line {x1} {y1} {x2} {y2} stroke={f.tone} stroke-width=".8" opacity=".75" />{/each}{#each [...f.has.keys()] as s}{@const [x, y] = f.mini(s)}<circle cx={x} cy={y} r={s === now ? 3.6 : f.n > 12 ? 1.6 : 2.3} fill={s === now ? '#fff' : tone(s.g)} />{/each}{#if f.n < 13}{@const [x, y] = f.mini(f.hub)}<circle cx={x} cy={y} r="1.7" fill="#ffe2a8" />{/if}</svg><span title={f.name}>{short(f.name)}</span><b>{f.n}</b></button>
      {#if f === main}<svg class="h-go" width="9" height="15" viewBox="0 0 10 16" aria-hidden="true"><path d="M2 1l6 7-6 7" fill="none" stroke="currentColor" stroke-width="1.5" /></svg>{:else}<button class="h-plus" aria-pressed={f === mate} title={f === mate ? 'Stop comparing' : `Compare with ${main.name}`} aria-label={f === mate ? `Stop comparing with ${f.name}` : `Compare ${main.name} with ${f.name}`} onclick={() => { playing = false; open = kind = null; mate = mate === f ? null : f; peek = null }}>{f === mate ? '×' : '+'}</button>{/if}</li>{/each}</ul>
    <div class="h-pager"><button disabled={!page} onclick={() => { playing = false; page-- }} aria-label="Earlier investors">←</button><span>{page * PER + 1}–{Math.min(investors.length, page * PER + PER)} of {investors.length}</span><button disabled={page === pages - 1} onclick={() => { playing = false; page++ }} aria-label="More investors">→</button></div></section>

  <p class="h-ask"><a class="h-door" href="#/time">Watch the money arrive</a><i></i><a class="h-pair" href="#/compare/openai/anthropic"><span style:color={ROSE}>OpenAI</span><u>×</u><span style:color={BLUE}>Anthropic</span><u>/</u><em><b>{pairN}</b> shared investors →</em></a><i></i><a class="h-door" href="#/play">Guess the constellation</a></p>
</Stage>

<style>
  .h-head .k-brand { left: 74px; top: 16px; height: 26px; line-height: 0; } :global(.k) .h-head .k-nav { left: 220px; top: 13px; gap: 16px; padding-left: 20px; border-left: 1px solid #ffffff55; line-height: 22px; font-size: 18.5px; }
  h1 { position: absolute; left: 786px; top: 58px; transform: translateX(-50%); font-size: 52px; line-height: 60px; white-space: nowrap; }
  .h-lead { position: absolute; left: 62px; top: 190px; width: 304px; padding-bottom: 20px; border-bottom: 1px solid var(--hair); font-size: 19px; line-height: 26px; font-style: italic; color: #efe6d8; }
  .h-panel { position: absolute; left: 62px; top: 314px; width: 306px; height: 446px; display: flex; flex-direction: column; } .h-title { position: relative; padding-left: 21px; } .h-title::before { content: ''; position: absolute; left: 0; top: 2px; bottom: 2px; width: 3px; border-radius: 2px; background: var(--c); box-shadow: 0 0 12px var(--c); } .h-title p { font-size: 20px; font-style: italic; } .h-logo { display: flex; align-items: center; gap: 12px; min-height: 46px; } .h-logo h2 { flex: 1; font-size: 36px; line-height: 1.08; } .h-logo .h-two { font-size: 25px; } .h-gold { color: var(--gold); }
  .h-share { display: flex; gap: 5px; margin: 20px 0 14px; } .h-share button { height: 10px; border-radius: 5px; background: var(--c); box-shadow: 0 0 12px -3px var(--c); transition: transform .15s; } .h-share button:hover { transform: scaleY(1.5); }
  .h-tally button { display: flex; align-items: center; gap: 19px; width: 100%; height: 40px; padding: 0 6px 0 3px; border-radius: 8px; font-size: 20.5px; } .h-tally button:hover { background: #ffffff0d; } i { flex: none; width: 13px; height: 13px; border-radius: 50%; background: var(--c); box-shadow: 0 0 10px -1px var(--c); } .h-tally b { margin-left: auto; font-weight: 440; font-variant-numeric: lining-nums; }
  .h-apart { padding: 5px 3px; font-size: 15.5px; font-style: italic; color: var(--dim); } .h-facts { margin: 8px 0 4px 21px !important; font-size: 16px; color: var(--dim); } .h-panel .k-scroll { flex: 1; min-height: 0; padding-right: 8px; } .h-gap { margin-top: 14px !important; }
  .h-row { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 32px; padding: 0 8px 0 6px !important; border-radius: 6px; font-size: 17.5px !important; line-height: 21px !important; } .h-row:hover, .h-row[aria-expanded='true'] { background: #ffffff10; } .h-row span { flex: 1; } .h-row i { width: 9px; height: 9px; } small { font-size: 15.5px; color: var(--dim); font-variant-numeric: lining-nums; }
  .h-proof { margin: 6px 0 14px 6px; padding-left: 13px; border-left: 1px solid var(--hair); font-size: 16px; } .h-proof .k-link { font-size: 16px; }
  .h-tour { position: absolute; left: 62px; top: 774px; width: 306px; display: flex; align-items: center; justify-content: space-between; padding-top: 14px; border-top: 1px solid var(--hair); color: #e9dcc4; } .h-tour button { min-width: 40px; height: 36px; display: grid; place-items: center; border: 1px solid #e9c98a55; border-radius: 18px; } .h-tour .h-play { padding: 0 24px; font-size: 16.5px; font-style: italic; } .h-tour button:hover { border-color: var(--gold); color: #fff; }
  .h-side { position: absolute; left: 1242px; top: 164px; width: 316px; } .h-side h2 { font-size: 37px; line-height: 42px; } .h-side > p { font-size: 17.5px; font-style: italic; } .h-side ul { margin-top: 12px; border-top: 1px solid #e9c98a99; } .h-side li { position: relative; display: flex; align-items: center; height: 50px; border-bottom: 1px solid #e9c98a45; color: var(--c); transition: opacity .2s; } .h-side li::before { content: ''; position: absolute; inset: 2px -10px; border-radius: 8px; background: transparent; transition: background .15s; } .h-side li:hover::before { background: #ffffff0c; } .h-side .h-on::before { background: color-mix(in srgb, var(--c) 8%, transparent); }
  .h-pick { position: relative; flex: 1; min-width: 0; display: flex; align-items: center; height: 100%; font-size: 20px !important; } .h-pick span { flex: 1; min-width: 0; margin-left: 20px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .h-pick b { width: 34px; text-align: right; font-weight: 440; font-size: 21px; font-variant-numeric: lining-nums; }
  .h-plus { position: relative; width: 28px; height: 28px; margin-left: 10px; margin-right: -4px; border-radius: 50% !important; font-size: 21px !important; line-height: 26px !important; text-align: center !important; color: #e9c98a99 !important; } .h-plus:hover, .h-plus[aria-pressed='true'] { background: #8fdcff !important; color: #06101c !important; } .h-go { position: relative; margin: 0 6px 0 19px; }
  .h-pager { display: flex; align-items: center; justify-content: space-between; height: 44px; font-size: 16px; font-style: italic; color: var(--dim); } .h-pager button { width: 44px; height: 32px; text-align: center; font-size: 19px; font-style: normal; color: var(--cream); border-radius: 16px; } .h-pager button:hover:enabled { background: #ffffff14; } .h-pager button:disabled { opacity: .3; cursor: default; }
  .h-find { position: absolute; z-index: 5; right: 74px; top: 9px; width: 282px; height: 32px; } .h-find > svg { position: absolute; left: 2px; top: 8px; } .h-find input { width: 100%; height: 32px; padding: 0 6px 0 30px; box-sizing: border-box; border: 0; border-radius: 6px; background: none; color: var(--cream); font: italic 440 17.5px 'Atlas Serif', Georgia, serif; } .h-find input::placeholder { color: #c9c0b1; } .h-find input:focus { background: #0c1626; }
  .h-find ul { position: absolute; right: 0; top: 46px; width: 340px; padding: 7px; box-sizing: border-box; border: 1px solid var(--hair); border-radius: 12px; background: #0a1220f7; box-shadow: 0 20px 50px #000c; } .h-find li { display: flex; justify-content: space-between; align-items: center; min-height: 36px; padding: 0 11px; border-radius: 7px; cursor: pointer; } .h-find li[aria-selected='true'] { background: #ffffff17; } .h-none { color: var(--dim); }
  .h-ask { position: absolute; left: 62px; right: 42px; top: 834px; display: flex; align-items: center; justify-content: center; font-size: 29px; line-height: 38px; font-style: italic; } .h-ask a { text-decoration: none; } .h-pair { display: flex; align-items: center; gap: 13px; } .h-door { width: 240px; font-size: 21px; color: #e9dcc4; } .h-door:last-child { text-align: right; } .h-ask .h-door:hover { color: var(--gold); text-shadow: 0 0 18px var(--gold); } .h-ask i { flex: 1; width: auto; height: 1px; margin: 0 24px; border-radius: 0; box-shadow: none; background: linear-gradient(90deg, #e9c98a00, #e9c98a99); } .h-pair + i { transform: scaleX(-1); } .h-ask u { text-decoration: none; font-style: normal; color: #e6dccb; } .h-ask em { color: var(--gold); font-size: 25px; } .h-ask b { font-weight: 440; font-size: 30px; } .h-pair:hover em { text-shadow: 0 0 18px var(--gold); }
  .h-frame :global(*) { fill: none; stroke: #f1cd8a; stroke-width: 1.1; } .h-kind { cursor: pointer; transition: opacity .25s; } .h-kind text { font-size: 23px; font-style: italic; font-weight: 460; text-anchor: middle; } .h-kind:focus-visible { outline: none !important; } .h-kind:focus-visible text { text-decoration: underline; } .h-grip { fill: none; stroke: transparent; stroke-width: 40; }
  .h-names text { font-weight: 470; fill: #fffaf0; text-anchor: middle; paint-order: stroke; stroke: #050a13e0; stroke-width: 4px; stroke-linejoin: round; transition: opacity .2s; } .h-hub { pointer-events: none; animation: h-in .6s backwards; } .h-hub text { font-size: 21px; font-weight: 500; text-anchor: middle; paint-order: stroke; stroke: #050a13d0; stroke-width: 4px; stroke-linejoin: round; }
  .h-star { cursor: pointer; } .h-star:focus-visible { outline: none !important; } .h-star:focus-visible circle:last-child { stroke: #fff; stroke-width: 1.5; } .h-ring { fill: none; stroke: #fff; stroke-width: 1.4; } .h-fade { transition: opacity .25s; }
  .h-line line { stroke-dasharray: 1; stroke-linecap: round; animation: h-draw var(--for) var(--at) linear backwards; } @keyframes h-draw { from { stroke-dashoffset: 1; } } .h-pop { animation: h-pop .5s var(--at) ease-out backwards; } @keyframes h-pop { from { transform: scale(.2); opacity: .2; } 60% { transform: scale(1.5); } } .h-names { animation: h-in .5s .9s backwards; } @keyframes h-in { from { opacity: 0; } } .h-dial { animation: h-turn 300s linear infinite; } @keyframes h-turn { to { transform: rotate(1turn); } }

  :global(.k-flow) { display: flex; flex-direction: column; :is(h1, .h-lead) { order: -1; } :is(h1, .h-lead, .h-panel, .h-tour, .h-side, .h-ask) { position: static; width: auto; height: auto; transform: none; } h1 { white-space: normal; text-wrap: balance; }
    .h-lead { margin: 10px 0 0; padding: 0; border: 0; font-size: 18px; } .h-chart { width: calc(100% + 24px); height: auto; margin: 8px -12px 0; touch-action: manipulation; } .h-kind text { font-size: 30px; }
    .h-panel { margin-top: 14px; } .h-tally button, .h-row { min-height: 44px; } .h-side { margin-top: 38px; } .h-tour { margin-top: 18px; } .h-tour button { min-width: 48px; height: 44px; border-radius: 22px; } .h-side li { height: 58px; } .h-plus { width: 44px; height: 44px; line-height: 42px !important; margin-right: -8px; } .h-pager button { width: 56px; height: 44px; }
    .h-ask { flex-direction: column; gap: 12px; margin-top: 34px; font-size: 24px; } .h-ask i { display: none; } .h-pair { order: -1; flex-wrap: wrap; justify-content: center; } .h-door { width: auto; min-height: 44px; line-height: 44px; } }
</style>
