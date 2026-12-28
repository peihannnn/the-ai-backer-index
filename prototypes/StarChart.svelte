<script>
  // Throwaway: Home 3. One star chart where every backed company has a fixed place. An investor is the figure its companies make.
  import { FIGURES } from './figures.js'
  import { chartData } from './chart-data.js'
  let { atlas, evidence } = $props()
  const W = 1440, H = 900, CX = 800, CY = 470, R = 336, GOLD = '#ffcb6b', ICE = '#86dcff', calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const data = chartData(atlas, evidence), { investors, companies: stars } = data
  let seed = 29
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const tone = (g) => `rgb(${FIGURES[g].c})`, polar = (a, r) => [CX + Math.cos(a) * r, CY + Math.sin(a) * r], count = (n, one, many) => `${n} ${n === 1 ? one : many}`

  // --- Places: a slice for each kind of company; the more investors a company has, the nearer it is to the middle ---
  const ORDER = ['Model labs', 'Big tech', 'Chips & hardware', 'Cloud & data', 'Robotics & vehicles', 'Applications', 'Other AI'].filter((g) => stars.some((s) => s.g === g))
  const weight = ORDER.map((g) => 5 + stars.filter((s) => s.g === g).length), whole = weight.reduce((a, b) => a + b), slices = []
  let from = -Math.PI * 0.86
  ORDER.forEach((g, i) => { const wide = (weight[i] / whole) * Math.PI * 2; slices.push({ g, a: from + 0.02, b: from + wide - 0.02 }); from += wide })
  stars.forEach((s, i) => { const k = slices.find((q) => q.g === s.g); s.size = 1.7 + Math.sqrt(s.by.size) * 0.92; s.r0 = 62 + (R - 84) * Math.sqrt((i + 0.5) / stars.length); s.r = s.r0; s.a = k.a + (k.b - k.a) * (0.08 + 0.84 * rnd()); s.k = k })
  for (let t = 0; t < 280; t++) for (let i = 0; i < stars.length; i++) for (let j = i + 1; j < stars.length; j++) {
    const p = stars[i], q = stars[j], [px, py] = polar(p.a, p.r), [qx, qy] = polar(q.a, q.r), d = Math.hypot(px - qx, py - qy) || 0.1, want = 14 + (p.size + q.size) * 2.3; if (d >= want) continue
    const f = ((want - d) / d) * 0.25; for (const [s, x, y] of [[p, px - (qx - px) * f, py - (qy - py) * f], [q, qx + (qx - px) * f, qy + (qy - py) * f]]) { const pad = Math.min((s.k.b - s.k.a) / 2, 0.12, 9 / s.r); let a = Math.atan2(y - CY, x - CX); while (a < s.k.a) a += Math.PI * 2; while (a > s.k.a + Math.PI * 2) a -= Math.PI * 2; if (a > s.k.b + 1) a = s.k.a; s.a = Math.max(s.k.a + pad, Math.min(s.k.b - pad, a)); s.r = Math.max(s.r0 - 16, Math.min(Math.min(R - 18, s.r0 + 16), Math.hypot(x - CX, y - CY))) }
  }
  for (const s of stars) [s.x, s.y] = polar(s.a, s.r)

  // --- A figure: the shortest set of lines that joins an investor's companies. Such lines never cross. ---
  const made = new Map()
  function figure(me) {
    if (made.has(me)) return made.get(me)
    const left = [...me.backs.keys()], first = left.reduce((a, b) => (b.r < a.r ? b : a)), done = [{ s: first, at: 0 }], lines = []; left.splice(left.indexOf(first), 1)
    while (left.length) { let best = null; for (const p of done) for (const s of left) { const d = Math.hypot(p.s.x - s.x, p.s.y - s.y); if (!best || d < best.d) best = { p, s, d } } lines.push({ a: best.p.s, b: best.s, d: best.d, from: best.p.at }); done.push({ s: best.s, at: best.p.at + best.d }); left.splice(left.indexOf(best.s), 1) }
    const far = Math.max(1, ...done.map((p) => p.at)), f = { me, id: me.id, name: me.name, n: done.length, has: me.backs, when: new Map(done.map((p) => [p.s, p.at / far])), lines: lines.map((l) => ({ ...l, from: l.from / far, d: l.d / far })) }
    made.set(me, f); return f
  }

  // --- State: what is chosen stays; what is pointed at only shows for as long as you point ---
  const asked = investors.find((c) => c.id === new URLSearchParams(location.search).get('investor'))
  let main = $state.raw(figure(asked ?? investors[0])), mate = $state.raw(null), peek = $state.raw(null), open = $state.raw(null), star = $state.raw(null), kind = $state(null), kindPeek = $state(null)
  let playing = $state(!calm && !asked), tick = $state(0), page = $state(asked ? Math.floor(investors.indexOf(asked) / 10) : 0), read = $state(null), typed = $state(''), at = $state(0), finding = $state(false), inside = $state(false), input = $state(), w = $state(innerWidth), h = $state(innerHeight)
  const PER = 10, pages = Math.ceil(investors.length / PER), fit = $derived(Math.min(w / W, h / H))
  function show(me, keep = false) { const f = figure(me); if (!keep) { playing = false; page = Math.floor(investors.indexOf(me) / PER) } open = star = kind = kindPeek = peek = null; if (mate === f || keep) mate = null; if (f !== main) { main = f; tick++ } }
  function look(s) { playing = false; open = s; star = null; kind = kindPeek = null; read = s.by.has(main.me) ? main.id : null }
  const step = (d) => show(investors[(investors.indexOf(main.me) + d + investors.length) % investors.length])
  function back() { if (open) open = null; else if (kind) kind = null; else mate = null }
  $effect(() => { if (!playing || inside) return; const t = setInterval(() => show(investors[(investors.indexOf(main.me) + 1) % PER], true), 6500); return () => clearInterval(t) })
  const other = $derived(peek ?? mate), now = $derived(star ?? open), area = $derived(now ? null : (kindPeek ?? kind))
  // While the mouse is on the panel, pointing lights the chart but never swaps the list under the mouse.
  const told = $derived(inside ? open : now), toldArea = $derived(told ? null : inside ? kind : area)
  const both = $derived(other ? [...main.has.keys()].filter((s) => other.has.has(s)).sort((a, b) => b.by.size - a.by.size) : [])
  const list = $derived(ORDER.map((g) => ({ g, all: [...main.has.values()].filter((t) => t.b.g === g).sort((a, b) => b.b.by.size - a.b.by.size) })).filter((k) => k.all.length).sort((a, b) => b.all.length - a.all.length))
  const backers = $derived(told ? [...told.by.values()].sort((x, y) => (y.a === main.me) - (x.a === main.me) || y.a.backs.size - x.a.backs.size || x.a.name.localeCompare(y.a.name)) : [])
  const short = (n) => (n.length > 16 ? n.replace(/ (Venture Partners|Capital Partners|Capital Management|Investment Group|Investment Management|Partners|Ventures|Management|Group)$/, '') : n)
  const plates = $derived(investors.slice(page * PER, page * PER + PER).map(figure))

  // --- Search ---
  const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '')
  const found = $derived.by(() => { const q = plain(typed).trim(); if (!q) return []; const rank = (c) => { const n = plain(c.full); return n.startsWith(q) ? 0 : n.includes(` ${q}`) ? 1 : n.includes(q) ? 2 : 9 }
    return [...investors.map((c) => ({ c, role: 'investor', n: c.backs.size })), ...stars.map((c) => ({ c, role: 'company', n: c.by.size }))].map((x) => ({ ...x, k: rank(x.c) })).filter((x) => x.k < 9).sort((a, b) => a.k - b.k || b.n - a.n).slice(0, 8) })
  function take(x) { if (!x) return; typed = ''; finding = false; input?.blur(); if (x.role === 'investor') show(x.c); else look(x.c) }
  function typing(e) { if (e.key === 'ArrowDown') { at = Math.min(at + 1, found.length - 1); e.preventDefault() } else if (e.key === 'ArrowUp') { at = Math.max(at - 1, 0); e.preventDefault() } else if (e.key === 'Enter') take(found[at]); else if (e.key === 'Escape') { typed = ''; input.blur() } e.stopPropagation() }
  function keys(e) { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'Escape') back(); else if (e.key === '/') { e.preventDefault(); input.focus() } }

  // --- Names beside the stars, off the lines, the other stars and each other ---
  // Widths are kept once the font has arrived, so pointing at something never measures, or moves, a name again.
  let widths = $state.raw(new Map())
  const wide = (t, big) => { const known = widths, key = `${big}${t}`; if (!known.has(key)) { const x = document.createElement('canvas').getContext('2d'); x.font = `${big ? 600 : 500} ${big ? 14 : 13}px 'Libre Franklin', Arial, sans-serif`; known.set(key, x.measureText(t).width) } return known.get(key) }
  Promise.all(['500 13px', '600 14px'].map((f) => document.fonts.load(`${f} 'Libre Franklin'`))).then(() => document.fonts.ready).then(() => (widths = new Map()))
  const names = $derived.by(() => {
    const drawn = area ? [] : [...main.lines, ...(other?.lines ?? [])], base = area ? stars.filter((s) => s.g === area) : other ? both : [...main.has.keys()], shown = [...base].sort((a, b) => b.by.size - a.by.size), taken = [], out = []
    if (now) { if (!shown.includes(now)) shown.push(now) }
    const round = area ? base : other ? [...main.has.keys(), ...other.has.keys()] : base
    for (const s of shown) {
      const big = s.by.size > 9, m = wide(s.name, big), tall = 15; let best = null
      for (const gap of [s.size + 7, s.size + 14, s.size + 24, s.size + 36]) for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.283, x = s.x + Math.cos(a) * (gap + m / 2), y = s.y + Math.sin(a) * (gap + tall / 2), b = [x - m / 2 - 3, y - tall / 2, x + m / 2 + 3, y + tall / 2]
        if (Math.hypot(Math.max(Math.abs(b[0] - CX), Math.abs(b[2] - CX)), y - CY) > R + 4) continue
        let c = (gap - s.size) * 0.4 + Math.abs(Math.sin(a)) * 3; for (const o of taken) if (b[0] < o[2] && o[0] < b[2] && b[1] < o[3] && o[1] < b[3]) c += 200
        for (const l of drawn) for (let t = 0; t <= 1; t += 0.04) { const px = l.a.x + (l.b.x - l.a.x) * t, py = l.a.y + (l.b.y - l.a.y) * t; if (px > b[0] && px < b[2] && py > b[1] && py < b[3]) c += 5 }
        for (const o of round) if (o !== s && o.x > b[0] - 4 && o.x < b[2] + 4 && o.y > b[1] - 4 && o.y < b[3] + 4) c += 90
        if (!best || c < best.c) best = { c, s, x, y, b, big }
      }
      if (best && (best.c < 200 || s === now)) { taken.push(best.b); out.push(best) }
    }
    return out
  })
  const slice = (k) => { const flip = Math.sin((k.a + k.b) / 2) > 0.25, [a, b] = flip ? [k.b + 0.2, k.a - 0.2] : [k.a - 0.2, k.b + 0.2], r = R + (flip ? 37 : 24), [x0, y0] = polar(a, r), [x1, y1] = polar(b, r); return `M${x0} ${y0}A${r} ${r} 0 ${Math.abs(b - a) > Math.PI ? 1 : 0} ${flip ? 0 : 1} ${x1} ${y1}` }
  const edge = (k, r) => { const [x0, y0] = polar(k.a, r), [x1, y1] = polar(k.b, r); return `M${x0} ${y0}A${r} ${r} 0 ${k.b - k.a > Math.PI ? 1 : 0} 1 ${x1} ${y1}` }
  const wedge = (k) => { const [x0, y0] = polar(k.a, 40), [x1, y1] = polar(k.b, 40), [x2, y2] = polar(k.b, R), [x3, y3] = polar(k.a, R), long = k.b - k.a > Math.PI ? 1 : 0; return `M${x0} ${y0}A40 40 0 ${long} 1 ${x1} ${y1}L${x2} ${y2}A${R} ${R} 0 ${long} 0 ${x3} ${y3}Z` }
  const dust = Array.from({ length: 300 }, () => [rnd() * 100, rnd() * 100, rnd()])
  // For the check script.
  window.chart = { data, investors, stars, main: () => main.name, named: () => names.length, playing: () => playing, crossings: () => investors.map(figure).reduce((n, f) => n + f.lines.reduce((m, l, i) => m + f.lines.slice(i + 1).filter((o) => { const side = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); return ![l.a, l.b].some((s) => s === o.a || s === o.b) && side(l.a, l.b, o.a) * side(l.a, l.b, o.b) < 0 && side(o.a, o.b, l.a) * side(o.a, o.b, l.b) < 0 }).length, 0), 0) }
</script>

<svelte:window bind:innerWidth={w} bind:innerHeight={h} onkeydown={keys} />

{#snippet lines(f, c, id)}{#each f.lines as l (id + l.a.id + l.b.id)}<g class="line" style:--at="{l.from * 1100}ms" style:--for="{Math.max(120, l.d * 1100)}ms"><line x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} stroke={c} stroke-width="7" opacity=".1" pathLength="1" /><line x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} stroke={c} stroke-width="1.5" pathLength="1" /></g>{/each}{/snippet}
{#snippet company(s, tie)}<li><button class="row" onclick={() => look(s)} onpointerenter={() => (star = s)} onpointerleave={() => (star = null)}><i style:background={tie?.caveat ? 'none' : tone(s.g)} style:border-color={tone(s.g)}></i><span>{s.name}</span><small>{s.by.size}</small></button></li>{/snippet}

<div class="sky"><svg width="100%" height="100%" aria-hidden="true">{#each dust as [x, y, b]}<circle class={[b > 0.9 && 'twinkle']} style:animation-delay="{-b * 90 + 81}s" cx="{x}%" cy="{y}%" r={b > 0.93 ? 1.2 : 0.6} fill="#d6e4ff" opacity={0.08 + b * b * 0.4} />{/each}</svg></div>
<main class="stage" style:transform="translate(-50%, -50%) scale({fit})">
  <svg viewBox="0 0 {W} {H}" width={W} height={H} role="img" aria-label="Star chart of {stars.length} AI companies. {main.name} backs {main.n}: {[...main.has.keys()].map((s) => s.name).join(', ')}.">
    <defs>{#each ORDER as g, i}<radialGradient id="g{i}"><stop stop-color="#fff" /><stop offset=".2" stop-color={tone(g)} stop-opacity=".75" /><stop offset="1" stop-color={tone(g)} stop-opacity="0" /></radialGradient><radialGradient id="w{i}" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={R}><stop offset=".3" stop-color={tone(g)} stop-opacity="0" /><stop offset="1" stop-color={tone(g)} stop-opacity=".15" /></radialGradient><path id="p{i}" d={slice(slices[i])} />{/each}</defs>
    {#each slices as k, i}<!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
      <g class="kind" opacity={area && area !== k.g ? 0.3 : 1} onclick={() => { playing = false; open = null; kind = kind === k.g ? null : k.g }}><path d={wedge(k)} fill="url(#w{i})" style:pointer-events="none" /><path d={edge(k, R + 8)} fill="none" stroke={tone(k.g)} stroke-width={area === k.g ? 6 : 3} stroke-linecap="round" /><path class="grip" d={edge(k, R + 22)} onpointerenter={() => (kindPeek = k.g)} onpointerleave={() => (kindPeek = null)} /><text fill={tone(k.g)}><textPath href="#p{i}" startOffset="50%">{FIGURES[k.g].say}</textPath></text></g>{/each}
    {#each [0.36, 0.64, 1] as q}<circle cx={CX} cy={CY} r={R * q} fill="none" stroke="#a9c8ff" opacity=".12" />{/each}
    <g class="dial" style:transform-origin="{CX}px {CY}px">{#each Array(180) as _, i}{@const a = (i / 180) * 6.2832}{@const [x0, y0] = polar(a, R - 1)}{@const [x1, y1] = polar(a, R - (i % 15 ? 5 : 11))}<line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#a9c8ff" opacity=".28" />{/each}</g>

    {#key main.id + tick}<g class="fade" opacity={area ? 0.12 : now && !main.has.has(now) ? 0.25 : 1}>{@render lines(main, GOLD, 'm')}</g>{/key}
    {#if other && !area}{#key other.id}<g class="fade" opacity={now && !other.has.has(now) ? 0.25 : 1}>{@render lines(other, ICE, 'o')}</g>{/key}{/if}

    {#each stars as s (s.id)}{@const mine = main.has.has(s)}{@const its = !!other?.has.has(s)}{@const on = area ? s.g === area : mine || its || s === now}{@const i = ORDER.indexOf(s.g)}
      <!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
      <g class="star" data-id={s.id} onpointerenter={() => (star = s)} onpointerleave={() => (star = null)} onclick={() => look(s)}>
        {#key on && main.id + tick}<circle class={[on && 'pop']} style:--at="{(main.when.get(s) ?? 0) * 1100}ms" style:transform-origin="{s.x}px {s.y}px" cx={s.x} cy={s.y} r={on ? s.size * 3.6 + 3 : s.size * 1.5} fill="url(#g{i})" opacity={on ? 1 : area ? 0.15 : 0.45} />{/key}
        <circle cx={s.x} cy={s.y} r={on ? s.size * 0.8 : s.size * 0.42} fill="#fff" opacity={on ? 1 : 0.5} />
        {#if (mine && its && !area) || s === now}<circle class="ring" cx={s.x} cy={s.y} r={s.size * 2 + 6} />{/if}
        <circle cx={s.x} cy={s.y} r="12" fill="transparent" />
      </g>{/each}
    {#key main.id + tick}<g class="names">{#each names as n (n.s.id)}<text x={n.x} y={n.y + 4.5} class={[n.big && 'big']} opacity={now && n.s !== now ? 0.4 : 1}>{n.s.name}</text>{/each}</g>{/key}
  </svg>

  <header><b>The AI Backer Index</b><a href="?view=compare">Compare</a><span>About</span></header>
  <h1>Every investor<br />draws its own<br />constellation.</h1>
  <p class="lead">Each star is an AI company. The lines join the companies that one investor backs.</p>

  <section class="panel" onpointerenter={() => (inside = true)} onpointerleave={() => (inside = false)} style:--c={told ? tone(told.g) : toldArea ? tone(toldArea) : GOLD} aria-live="polite">
    {#if told}
      <div class="top"><h2>{told.name}</h2>{#if open}<button class="x" onclick={back} aria-label="Close {told.name}">×</button>{/if}</div>
      <p class="sub">{[FIGURES[told.g].say, told.country, told.founded && `founded ${told.founded}`].filter(Boolean).join(' · ')}</p><p class="sub strong">Backed by {count(told.by.size, 'investor', 'investors')}</p>
      <ul>{#each backers as t (t.a.id)}{@const me = open === told && read === t.a.id}<li><button class={['row', 'who', t.a === main.me && 'gold']} aria-expanded={me} onclick={() => { look(told); read = me ? null : t.a.id }}><span>{t.a.name}</span><small>{me ? '–' : '+'}</small></button>
        {#if me}<div class="proof">{#if t.caveat}<em>{t.caveat}</em>{/if}{#each t.records.toReversed().slice(0, 3) as r}{#if r.quote}<blockquote>“{r.quote}”</blockquote>{:else}<p>Our note: {r.note}{r.year ? ` (${r.year})` : ''}</p>{/if}<p class="src">{#each data.sourceOf(r) as q, i}{i ? ' · ' : ''}<a href={q.url} target="_blank" rel="noreferrer">{q.name}</a>{q.date ? `, ${q.date}` : ''}{/each}</p>{/each}{#if t.a !== main.me}<button class="go" onclick={() => show(t.a)}>See {t.a.name}’s constellation</button>{/if}</div>{/if}</li>{/each}</ul>
    {:else if toldArea}
      <div class="top"><h2>{FIGURES[toldArea].say}</h2>{#if kind}<button class="x" onclick={back} aria-label="Close this category">×</button>{/if}</div><p class="sub">{count(stars.filter((s) => s.g === toldArea).length, 'company', 'companies')}, by number of investors</p>
      <ul>{#each stars.filter((s) => s.g === toldArea) as s (s.id)}{@render company(s)}{/each}</ul>
    {:else if other}
      <div class="top"><h2 class="two"><span style:color={GOLD}>{main.name}</span> and <span style:color={ICE}>{other.name}</span></h2>{#if mate}<button class="x" onclick={back} aria-label="Stop comparing">×</button>{/if}</div><p class="sub">{both.length ? `Both back ${count(both.length, 'company', 'companies')}` : 'No shared company on record'}</p>
      <ul>{#each both as s (s.id)}{@render company(s)}{/each}</ul>
    {:else}
      <div class="top"><h2 style:color={GOLD}>{main.name}</h2></div><p class="sub">Backs {count(main.n, 'company', 'companies')}{data.related[main.id] ? `. Counted apart from ${data.related[main.id]}.` : ''}</p>
      <div class="bar">{#each list as k}<button style:flex={k.all.length} style:background={tone(k.g)} aria-label="{FIGURES[k.g].say}, {k.all.length}" onclick={() => (kind = k.g)} onpointerenter={() => (kindPeek = k.g)} onpointerleave={() => (kindPeek = null)}></button>{/each}</div>
      <ul>{#each list as k (k.g)}<li class="head" style:color={tone(k.g)}>{FIGURES[k.g].say}</li>{#each k.all as t (t.b.id)}{@render company(t.b, t)}{/each}{/each}</ul>
    {/if}
  </section>
  <a class="ask" href="?view=compare"><span>Who invested in both<br />OpenAI and Anthropic?</span><b>19 investors →</b></a>

  <div class="foot"><button onclick={() => step(-1)} aria-label="Previous investor">‹</button><button class="play" onclick={() => { playing = !playing; if (playing) { open = mate = kind = null; page = 0 } }} aria-label={playing ? 'Pause the tour' : 'Play the tour'}>{playing ? 'Pause' : 'Play tour'}</button><button onclick={() => step(1)} aria-label="Next investor">›</button></div>
  <p class="note">{stars.length} companies, {investors.length} investors, {data.ties} investments on record. Nearer the middle: more investors.</p>

  <aside>
    <div class="find"><input bind:this={input} bind:value={typed} oninput={() => (at = 0)} onfocus={() => { finding = true; playing = false }} onblur={() => (finding = false)} onkeydown={typing} placeholder="Find an investor or company" aria-label="Find an investor or company" role="combobox" aria-expanded={finding && !!typed} aria-controls="found" aria-activedescendant={found[at] ? `f${at}` : undefined} />
      {#if finding && typed}<ul id="found" role="listbox">{#each found as x, i (x.role + x.c.id)}<li id="f{i}" role="option" aria-selected={i === at} onpointerdown={(e) => { e.preventDefault(); take(x) }} onpointerenter={() => (at = i)}><span>{x.c.name}</span><small>{x.role === 'investor' ? `backs ${x.n}` : `${x.n} ${x.n === 1 ? 'investor' : 'investors'}`}</small></li>{:else}<li class="none">Nobody by that name on record</li>{/each}</ul>{/if}</div>
    <div class="plates">{#each plates as f (f.id)}{@const c = f === main ? GOLD : f === other ? ICE : null}{@const k = 45 / R}
      <div class={['plate', c && 'on']} style:--c={c ?? '#a9c8ff'} style:opacity={now && !f.has.has(now) ? 0.28 : 1} onpointerenter={() => { if (f !== main) peek = f }} onpointerleave={() => (peek = null)} role="presentation">
        <button class="pick" aria-pressed={f === main} aria-label="{f.name}, backs {f.n}" onclick={() => show(f.me)} onfocus={(e) => { if (f !== main && e.currentTarget.matches(':focus-visible')) peek = f }} onblur={() => (peek = null)}>
          <svg viewBox="-50 -50 100 100" width="96" height="96" aria-hidden="true"><circle r="47" class="disc" />{#each f.lines as l}<line x1={(l.a.x - CX) * k} y1={(l.a.y - CY) * k} x2={(l.b.x - CX) * k} y2={(l.b.y - CY) * k} stroke={c ?? '#c8d8f2'} stroke-width=".9" opacity=".75" />{/each}{#each [...f.has.keys()] as s}<circle cx={(s.x - CX) * k} cy={(s.y - CY) * k} r={s === now ? 4.5 : 1.9} fill={tone(s.g)} />{/each}</svg>
          <span title={f.name}>{short(f.name)}</span><small>{f.n}</small></button>
        {#if f !== main}<button class="plus" aria-pressed={f === mate} aria-label={f === mate ? `Stop comparing with ${f.name}` : `Compare ${main.name} with ${f.name}`} onclick={() => { playing = false; open = kind = null; mate = mate === f ? null : f; peek = null }}>{f === mate ? '×' : '+'}</button>{/if}</div>{/each}</div>
    <div class="pager"><button disabled={!page} onclick={() => { playing = false; page-- }} aria-label="Earlier investors">‹</button><span>{page * PER + 1}–{Math.min(investors.length, page * PER + PER)} of {investors.length}</span><button disabled={page === pages - 1} onclick={() => { playing = false; page++ }} aria-label="More investors">›</button></div>
  </aside>
</main>

<style>
  .sky { position: fixed; inset: 0; background: radial-gradient(ellipse at 55% 52%, #0e2136, #07111f 55%, #03070d); }
  .stage { position: fixed; left: 50%; top: 50%; width: 1440px; height: 900px; max-width: none; margin: 0; padding: 0; color: #fff; font: 14px/1.4 'Libre Franklin', Arial, sans-serif; }
  .stage > svg { position: absolute; inset: 0; user-select: none; -webkit-user-select: none; } .stage > svg text { pointer-events: none; }
  button { padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; } button:focus-visible, a:focus-visible, input:focus-visible { outline: 2px solid #fff; outline-offset: 2px; border-radius: 4px; } ul { margin: 0; padding: 0; list-style: none; } p { margin: 0; }
  header { position: absolute; left: 28px; top: 14px; display: flex; align-items: baseline; gap: 26px; height: auto; padding: 0; border: 0; background: none; color: #bccbe6; } header b { font: 500 21px Newsreader, serif; color: #fff; } header a { color: inherit; text-decoration: none; } header a:hover { color: #fff; }
  h1 { position: absolute; left: 28px; top: 84px; margin: 0; font: 440 48px/49px Newsreader, serif; letter-spacing: -.025em; } .lead { position: absolute; left: 28px; top: 242px; width: 330px; font-size: 15px; line-height: 22px; color: #bccbe6; }
  .panel { position: absolute; left: 28px; top: 312px; width: 350px; height: 462px; display: flex; flex-direction: column; margin: 0; padding: 0 0 0 14px; border: 0; background: none; box-sizing: border-box; }
  .panel::before { content: ''; position: absolute; left: 0; top: 4px; width: 2px; height: 50px; background: var(--c); transition: background .25s; }
  .top { display: flex; flex-direction: row; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 4px; padding: 0; } .panel .top h2 { margin: 0; padding: 0; font: 480 28px/32px Newsreader, serif; letter-spacing: -.01em; } .panel .top .two { font-size: 24px; line-height: 28px; } .x { flex: none; width: 28px; height: 28px; border-radius: 50%; background: #ffffff14; font-size: 18px; line-height: 28px; } .x:hover { background: #ffffff2e; }
  .sub { color: #bccbe6; font-size: 14px; } .strong { color: #fff; font-weight: 600; margin-top: 2px; }
  .bar { display: flex; gap: 3px; height: 8px; margin-top: 12px; } .bar button { border-radius: 4px; transition: transform .15s; } .bar button:hover { transform: scaleY(1.7); }
  .panel ul { flex: 1; min-height: 0; margin-top: 10px; padding: 2px 8px 24px 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #ffffff30 transparent; mask-image: linear-gradient(#000 calc(100% - 30px), transparent); -webkit-mask-image: linear-gradient(#000 calc(100% - 30px), transparent); }
  .head { padding: 10px 0 3px; font: italic 480 16px Newsreader, serif; } .head:first-child { padding-top: 0; }
  .row { display: flex; align-items: center; gap: 9px; width: 100%; min-height: 27px; padding: 0 8px 0 6px; border-radius: 5px; text-align: left; } .row:hover, .row[aria-expanded='true'] { background: #ffffff12; } .row i { flex: none; width: 9px; height: 9px; border: 1.5px solid; border-radius: 50%; } .row span { flex: 1; } .row small { color: #92a6c8; font-size: 12.5px; font-variant-numeric: tabular-nums; } .gold { color: #ffcb6b; }
  .proof { margin: 4px 0 10px 6px; padding-left: 11px; border-left: 1px solid #ffffff30; font-size: 13.5px; line-height: 1.45; color: #dbe5f7; } .proof em { display: inline-block; margin-bottom: 5px; padding: 1px 8px; border: 1px dashed #ffcb6b99; border-radius: 9px; font-size: 12px; font-style: normal; color: #ffcb6b; } blockquote { margin: 0; padding: 0; border: 0; font: 400 15.5px/1.42 Newsreader, serif; color: #fff; } .src { margin: 3px 0 10px; font-size: 12px; color: #92a6c8; } .src a { color: #bcd3ff; } .go { color: #ffcb6b; font-weight: 600; } .go:hover { text-decoration: underline; }
  .ask { position: absolute; left: 28px; top: 796px; width: 372px; height: 62px; display: flex; align-items: center; justify-content: space-between; padding: 0 12px 0 16px; border: 1px solid #ffcb6b59; border-radius: 6px; background: #071322; color: #fff; text-decoration: none; font: 440 17px/22px Newsreader, serif; transition: border-color .2s; } .ask:hover { border-color: #ffcb6b; } .ask b { padding: 7px 10px; border-radius: 4px; background: #ffcb6b; color: #0a1220; font: 600 12.5px/18px 'Libre Franklin', sans-serif; }
  .foot { position: absolute; left: 800px; top: 850px; transform: translateX(-50%); display: flex; gap: 4px; } .foot button, .pager button { height: 28px; min-width: 28px; border-radius: 14px; background: #ffffff12; color: #dbe5f7; font-size: 17px; line-height: 26px; } .foot .play { min-width: 84px; font-size: 12.5px; } .foot button:hover, .pager button:hover:enabled { background: #ffffff2b; color: #fff; }
  .note { position: absolute; left: 28px; top: 870px; font-size: 12px; color: #92a6c8; white-space: nowrap; }
  aside { position: absolute; left: 1184px; top: 62px; width: 242px; height: auto; max-height: none; margin: 0; padding: 0; border: 0; overflow: visible; background: none; box-sizing: border-box; } .find { position: relative; z-index: 3; } .find input { width: 100%; height: 34px; padding: 0 12px; border: 1px solid #a9c8ff40; border-radius: 17px; background: #0a1828; color: #fff; font: 13.5px 'Libre Franklin', sans-serif; box-sizing: border-box; } .find input::placeholder { color: #92a6c8; }
  .find ul { position: absolute; right: 0; top: 40px; width: 300px; padding: 6px; border: 1px solid #a9c8ff40; border-radius: 10px; background: #0c1c30; box-shadow: 0 14px 40px #000a; box-sizing: border-box; } .find li { display: flex; justify-content: space-between; align-items: center; min-height: 32px; padding: 0 9px; border-radius: 6px; cursor: pointer; } .find li[aria-selected='true'] { background: #ffffff18; } .find small { color: #92a6c8; } .find .none { color: #92a6c8; cursor: default; }
  .plates { display: grid; grid-template-columns: 1fr 1fr; gap: 3px 2px; margin-top: 10px; } .plate { position: relative; height: 141px; transition: opacity .2s; } .pick { display: grid; justify-items: center; align-content: start; width: 100%; height: 100%; } .pick svg { transition: transform .2s; } .plate:hover .pick svg { transform: scale(1.05); } .disc { fill: #0a1828; stroke: var(--c); stroke-opacity: .25; } .on .disc, .plate:hover .disc { stroke-opacity: 1; stroke-width: 1.8; }
  .pick span { max-width: 114px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 480 13.5px/19px Newsreader, serif; } .on .pick span { color: var(--c); } .pick small { font-size: 12px; line-height: 15px; color: #92a6c8; }
  .plus { position: absolute; right: 8px; top: 2px; width: 24px; height: 24px; border: 1px solid #86dcff80; border-radius: 50%; background: #0c1c30; color: #86dcff; font-size: 16px; line-height: 20px; opacity: 0; transition: opacity .15s; } .plate:hover .plus, .plus:focus-visible, .plus[aria-pressed='true'] { opacity: 1; } .plus:hover { background: #86dcff; color: #0a1220; }
  .pager { display: flex; align-items: center; justify-content: space-between; margin-top: 4px; color: #92a6c8; font-size: 12.5px; } .pager button:disabled { opacity: .3; cursor: default; }
  .kind { transition: opacity .25s; } .kind text { font: italic 480 19px Newsreader, serif; text-anchor: middle; } .grip { fill: none; stroke: transparent; stroke-width: 36; cursor: pointer; }
  .names text { font-size: 13px; font-weight: 500; fill: #fff; text-anchor: middle; paint-order: stroke; stroke: #06101ddd; stroke-width: 4px; stroke-linejoin: round; transition: opacity .2s; } .names .big { font-size: 14px; font-weight: 600; }
  .star { cursor: pointer; } .ring { fill: none; stroke: #fff; stroke-width: 1.4; animation: ring .3s ease-out; } @keyframes ring { from { opacity: 0; stroke-width: 7; } } .fade { transition: opacity .25s; }
  .line line { stroke-dasharray: 1; stroke-linecap: round; animation: draw var(--for) var(--at) linear backwards; } @keyframes draw { from { stroke-dashoffset: 1; } }
  .pop { animation: pop .5s var(--at) ease-out backwards; } @keyframes pop { from { transform: scale(.2); opacity: .2; } 60% { transform: scale(1.5); } }
  .names { animation: names .5s .9s backwards; } @keyframes names { from { opacity: 0; } } .dial { animation: turn 240s linear infinite; } @keyframes turn { to { transform: rotate(1turn); } } .twinkle { animation: twinkle 5s ease-in-out infinite; } @keyframes twinkle { 50% { opacity: .08; } }
  @media (prefers-reduced-motion: reduce) { .stage :global(*), .sky :global(*) { animation: none !important; transition: none !important; } }
</style>
