<script>
  // Time machine: a ring for every year, a star for every investment, in the year it is first on record. The address holds the year: #/time/2024
  import Stage from './Stage.svelte'
  import Mark from './Mark.svelte'
  import Nav from './Nav.svelte'
  import Records from './Records.svelte'
  import { say, tone } from './chart.js'
  import { starData, years } from './data.js'
  import { GOLD, count, short, wide } from './draw.svelte.js'
  import { flows, pointed } from './view.svelte.js'
  let { atlas, evidence, year } = $props()
  // svelte-ignore state_referenced_locally
  const data = starData(atlas, evidence), { list, none } = years(data), last = list.length - 1, flow = $derived(flows()), calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const X = 800, Y = 440, IN = 104, OUT = 342, ring = (i) => IN + ((OUT - IN) * i) / last
  // Investments in the same company stand side by side, and the groups share out the ring. Nothing else is meant by a star's place.
  const stars = list.flatMap((g, i) => {
    const r = ring(i), room = Math.PI * 2 * r, n = g.ties.length, pitch = Math.min(17, room / (n + g.into.length * 1.2)), gap = (room - n * pitch) / g.into.length, out = []
    let along = r * -1.05 - ((g.into[0]?.n ?? 0) * pitch) / 2
    for (const { c } of g.into) { for (const t of g.ties) if (t.b === c) { const a = along / r; out.push({ t, i, k: out.length, a, x: X + Math.cos(a) * r, y: Y + Math.sin(a) * r, c: tone(c.g), s: 2.3 + Math.min(1.7, Math.sqrt(t.a.backs.size) * 0.4) }); along += pitch } along += gap }
    return out
  })
  const wanted = $derived(list.findIndex((g) => g.y === +year))
  // svelte-ignore state_referenced_locally
  let at = $state(wanted >= 0 ? wanted : calm ? last : 0), playing = $state(wanted < 0 && !calm), hot = $state.raw(null), open = $state.raw(null)
  const g = $derived(list[at]), so = $derived(list.slice(0, at + 1).reduce((n, q) => n + q.ties.length, 0)), top = Math.max(...list.map((q) => q.ties.length)), told = $derived(hot ?? open)
  $effect(() => { if (!playing) return; const t = setTimeout(() => { if (at < last) at++; else playing = false }, 700 + Math.min(900, list[at].ties.length * 12)); return () => clearTimeout(t) })
  $effect(() => { if (wanted >= 0) { at = wanted; playing = false; open = null } })
  const go = (i) => { i = Math.max(0, Math.min(last, i)); playing = false; open = hot = null; if (list[i].y !== +year) location.replace(`#/time/${list[i].y}`); else at = i }
  function play() { open = hot = null; if (playing) { playing = false; return } if (at === last) at = 0; if (year) history.replaceState(null, '', '#/time'); playing = true }
  // The names of the year's largest groups, outside the last ring and joined to their stars.
  const signs = $derived.by(() => { const out = [], r = ring(at); for (const { c, n } of g.into.slice(0, 7)) { if (n < 2 && out.length > 3) continue; const mine = stars.filter((s) => s.i === at && s.t.b === c), a = mine.reduce((m, s) => m + s.a, 0) / mine.length, cos = Math.cos(a), sin = Math.sin(a), w = wide(`${c.name} ${n}`, 18) + 12, x = X + cos * (OUT + 26), y = Y + sin * (OUT + 26) + (Math.abs(cos) < 0.25 ? Math.sign(sin) * 8 : 0), left = Math.abs(cos) < 0.25 ? x - w / 2 : cos > 0 ? x : x - w, box = [left - 6, y - 14, left + w + 6, y + 14]
      if (y < 78 || y > 806 || box[0] < 398 || box[2] > 1284 || out.some((o) => box[0] < o.box[2] && o.box[0] < box[2] && box[1] < o.box[3] && o.box[1] < box[3])) continue
      out.push({ c, n, box, x: left + w / 2, y, line: `M${X + cos * (r + 9)} ${Y + sin * (r + 9)}L${X + cos * (OUT + 19)} ${Y + sin * (OUT + 19)}` }) } return out })
  const tip = $derived(hot ? stars.find((s) => s.t === hot) : null)
  const keys = (e) => { if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input')) return; if (e.key === 'ArrowRight') go(at + 1); else if (e.key === 'ArrowLeft') go(at - 1); else if (e.key === 'Escape') open = null; else return; e.preventDefault() }
  function tap(e) { const m = e.currentTarget.getScreenCTM(), x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d, near = stars.filter((s) => s.i <= at).reduce((p, q) => (!p || Math.hypot(q.x - x, q.y - y) < Math.hypot(p.x - x, p.y - y) ? q : p), null); if (near && Math.hypot(near.x - x, near.y - y) < (flow ? 34 : 10)) { playing = false; open = near.t } }
  if (import.meta.env.DEV) window.time = { list, stars, none, go, at: () => at, playing: () => playing }
</script>

<svelte:window onkeydown={keys} />
<Stage haze={0.6} page="time">
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <svg class="t-sky" viewBox={flow ? `${X - 402} ${Y - 402} 804 804` : '0 0 1600 900'} width={flow ? null : 1600} height={flow ? null : 900} role="img" aria-label="{g.y}: {count(g.ties.length, 'investment', 'investments')} first on record, {so} so far" onclick={tap}>
    <defs><radialGradient id="t-c"><stop stop-color="#1c2b4c" stop-opacity=".9" /><stop offset=".7" stop-color="#0b1426" stop-opacity=".8" /><stop offset="1" stop-color="#0b1426" stop-opacity="0" /></radialGradient><radialGradient id="t-glow" gradientUnits="userSpaceOnUse" cx={X} cy={Y} r={OUT + 60}><stop offset=".2" stop-color="#4668b8" stop-opacity=".16" /><stop offset="1" stop-color="#4668b8" stop-opacity="0" /></radialGradient><filter id="t-b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6" /></filter></defs>
    <circle cx={X} cy={Y} r={OUT + 60} fill="url(#t-glow)" />
    {#each list as q, i (q.y)}<circle class="t-ring" cx={X} cy={Y} r={ring(i)} stroke={i === at ? GOLD : '#a9bce0'} stroke-width={i === at ? 1.4 : 0.8} opacity={i === at ? 0.9 : i < at ? 0.2 : 0.09} />{/each}
    <circle class="t-ring" cx={X} cy={Y} r={ring(at)} stroke={GOLD} stroke-width="7" opacity=".3" filter="url(#t-b)" /><circle cx={X} cy={Y} r={IN - 8} fill="url(#t-c)" />
    {#each stars as s (s.t)}{#if s.i <= at}{@const now = s.i === at}{@const on = s.t === told}<g class={['t-star', now && 't-new']} style:--at="{playing || now ? Math.min(900, s.k * 9) : 0}ms" role="presentation" onpointerenter={pointed(() => (hot = s.t))} onpointerleave={() => (hot = null)}><circle cx={s.x} cy={s.y} r={s.s * (on ? 4.4 : now ? 2.7 : 1.9)} fill={s.c} opacity={on ? 0.6 : now ? 0.34 : 0.13} /><circle cx={s.x} cy={s.y} r={on ? s.s * 1.7 : now ? s.s : s.s * 0.72} fill={now || on ? '#fff' : s.c} stroke={s.c} stroke-width={now || on ? 1.3 : 0} opacity={now || on ? 1 : 0.62} />{#if !flow}<circle cx={s.x} cy={s.y} r="8.500" fill="transparent" />{/if}</g>{/if}{/each}
    {#if !flow}{#each signs as q (q.c.id)}<path d={q.line} stroke={tone(q.c.g)} stroke-width="1" opacity=".6" /><text class="t-sign" x={q.x} y={q.y + 6} fill={tone(q.c.g)}>{q.c.name} <tspan fill="#fff">{q.n}</tspan></text>{/each}{/if}
    <text class="t-year" x={X} y={Y + 14} style:font-size={flow ? '84px' : '78px'}>{g.y}</text><text class="t-so" x={X} y={Y + 48} style:font-size={flow ? '30px' : '18px'}>{so} so far</text>
    {#if tip && !flow}{@const text = `${short(tip.t.a.name)} → ${tip.t.b.name}, ${tip.t.first.say}`}{@const w = wide(text, 17) + 28}{@const x = Math.max(w / 2 + 10, Math.min(1590 - w / 2, tip.x))}<g class="t-tip"><rect x={x - w / 2} y={tip.y - 52} width={w} height="34" rx="17" fill="#0a1220" stroke={tip.c} /><text {x} y={tip.y - 29.500}>{text}</text></g>{/if}
  </svg>
  {#if !flow}<Nav page="time" />{/if}

  <h1>Watch the money arrive.</h1><p class="t-lead">Every ring is a year. Every star is one investment in an AI company, in the first year it is on record.</p>
  <div class="t-bar"><button class="k-pill k-main" onclick={play}>{playing ? 'Pause' : at === last ? 'Play again' : 'Play'}</button><div class="t-years" role="group" aria-label="Year">{#each list as q, i (q.y)}<button aria-pressed={i === at} aria-label="{q.y}, {count(q.ties.length, 'investment', 'investments')}" class={[i <= at && 't-past']} onclick={() => go(i)}><i style:height="{q.ties.length ? 4 + (q.ties.length / top) * 40 : 1}px"></i><span>{flow ? `’${String(q.y).slice(2)}` : q.y}</span></button>{/each}</div></div>

  <section class="t-left" aria-live={playing ? 'off' : 'polite'}>{#if open}<div class="t-top"><h2><span style:color={GOLD}>{short(open.a.name)}</span> in <span style:color={tone(open.b.g)}>{open.b.name}</span></h2><button class="k-x" onclick={() => (open = null)} aria-label="Close the evidence"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="1.4" /></svg></button></div><p class="t-dim">First on record: {open.first.say}</p><div class="k-scroll t-grow"><Records tie={open} first={open.opening} /><p class="t-more"><a class="k-link" href="#/company/{open.b.id}">{open.b.name}’s profile</a></p></div>
    {:else}<h2>{g.y}</h2><p class="t-dim">{g.ties.length ? `${count(g.ties.length, 'investment', 'investments')} first on record` : 'No investment on record from this year'}</p>{#if g.into.length}<h3 class="k-caps">Backed by the most</h3><ul class="t-list">{#each g.into.slice(0, 7) as q (q.c.id)}<li><a href="#/company/{q.c.id}"><Mark id={q.c.id} size={20} color={tone(q.c.g)} /><span>{q.c.name}</span><b>{q.n}</b></a></li>{/each}</ul>{/if}{/if}</section>
  <section class="t-right">{#if g.by.length}<h3 class="k-caps">Busiest investors</h3><ul class="t-list">{#each g.by.slice(0, 7) as q (q.c.id)}<li><a href="#/?investor={q.c.id}"><span>{short(q.c.name)}</span><b>{q.n}</b></a></li>{/each}</ul>{/if}
    <ul class="t-key">{#each [...new Set(data.companies.map((c) => c.g))] as k (k)}<li><i style:--c={tone(k)}></i>{say(k)}</li>{/each}</ul><p class="t-note">{none} more investments have no date on record. The rings hold what our sources mention, not every investment ever made.</p></section>
</Stage>

<style>
  h1 { position: absolute; left: 48px; top: 104px; width: 360px; font-size: 46px; line-height: 48px; } .t-lead { position: absolute; left: 48px; top: 212px; width: 320px; font-size: 18px; line-height: 26px; font-style: italic; color: #e6decf; }
  .t-left { position: absolute; left: 48px; top: 330px; width: 318px; height: 452px; display: flex; flex-direction: column; } h2 { font-size: 40px; line-height: 1.1; font-variant-numeric: lining-nums; } .t-top { display: flex; justify-content: space-between; align-items: flex-start; } .t-top h2 { font-size: 27px; } .t-dim { margin: 4px 0 18px !important; font-size: 17px; font-style: italic; color: var(--dim); } .t-grow { flex: 1; min-height: 0; padding-right: 10px !important; } .t-more { margin-top: 14px !important; }
  .t-right { position: absolute; right: 44px; top: 212px; width: 262px; } h3.k-caps { margin-bottom: 8px !important; color: var(--gold); }
  .t-list a { display: flex; align-items: center; gap: 13px; min-height: 40px; border-bottom: 1px solid #e9c98a33; font-size: 19px; line-height: 22px; text-decoration: none; } .t-list span { flex: 1; } .t-list b { font-weight: 440; font-variant-numeric: lining-nums; } .t-list a:hover { color: var(--gold); }
  .t-key { display: flex; flex-wrap: wrap; gap: 5px 16px; margin-top: 26px !important; } .t-key li { display: flex; align-items: center; gap: 8px; font-size: 16px; } .t-key i { width: 10px; height: 10px; border-radius: 50%; background: var(--c); box-shadow: 0 0 9px var(--c); } .t-note { margin-top: 16px !important; font-size: 15px; line-height: 21px; font-style: italic; color: var(--dim); }
  .t-bar { position: absolute; left: 330px; right: 230px; bottom: 16px; display: flex; align-items: flex-end; gap: 28px; } .t-bar .k-pill { width: 138px; padding: 0; } .t-years { flex: 1; display: flex; } .t-years button { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; min-width: 0; height: 74px; text-align: center; font-size: 16px; font-variant-numeric: lining-nums; color: var(--dim); } .t-years i { width: 60%; border-radius: 3px 3px 0 0; background: #8b9ab855; transition: background .3s; } .t-years .t-past i { background: #ffd587aa; } .t-years button:hover { color: #fff; } .t-years button[aria-pressed='true'] { color: var(--gold); } .t-years button[aria-pressed='true'] i { background: var(--gold); box-shadow: 0 0 16px var(--gold); }
  .t-ring { fill: none; transition: opacity .4s, r .4s; } .t-year { font-weight: 400; letter-spacing: -.03em; text-anchor: middle; fill: #ffe9bd; font-variant-numeric: lining-nums; } .t-so { text-anchor: middle; font-style: italic; fill: #d8cfbf; font-variant-numeric: lining-nums; } .t-sign { font-size: 18px; font-weight: 470; text-anchor: middle; paint-order: stroke; stroke: #050a13d0; stroke-width: 4px; font-variant-numeric: lining-nums; } .t-tip { pointer-events: none; } .t-tip text { font-size: 17px; text-anchor: middle; fill: #fff; font-variant-numeric: lining-nums; }
  .t-star { cursor: pointer; } .t-new { animation: pop .45s var(--at) backwards; } @keyframes pop { from { opacity: 0; } }
  :global(.k-flow) { display: flex; flex-direction: column; :is(h1, .t-lead, .t-left, .t-right, .t-bar) { position: static; width: auto; height: auto; } .t-lead { margin-top: 10px; order: 1; } .t-sky { order: 2; width: calc(100% + 24px); height: auto; margin: 12px -12px 0; touch-action: manipulation; } .t-bar { order: 3; flex-direction: column; align-items: stretch; gap: 12px; margin-top: 8px; } .t-bar .k-pill { order: 2; width: 100%; } .t-years button { height: 84px; padding-bottom: 8px; font-size: 14px; } .t-left { order: 4; margin-top: 26px; } .t-right { order: 5; margin-top: 32px; } .t-list a { min-height: 46px; } }
</style>
