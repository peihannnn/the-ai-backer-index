<script>
  // Play: eight questions drawn from the records. Every right answer lights a star, and shows the words that prove it.
  import Stage from './Stage.svelte'
  import Nav from './Nav.svelte'
  import Mark from './Mark.svelte'
  import Records from './Records.svelte'
  import { CX, CY, R, chartOf, tone } from './chart.js'
  import { quiz, starData } from './data.js'
  import { GOLD, ROSE, random, short, spark, wide } from './draw.svelte.js'
  import { flows } from './view.svelte.js'
  let { atlas, evidence } = $props()
  // svelte-ignore state_referenced_locally
  const data = starData(atlas, evidence), { stars, figure } = chartOf(data), flow = $derived(flows()), GREEN = '#8df0b4', LETTERS = 'ABCD', KINDS = [...new Set(data.companies.map((c) => c.g))]
  let seed = $state(Math.floor(Math.random() * 1e9)), at = $state(0), marks = $state([]), chosen = $state.raw(null)
  const list = $derived(quiz(data, random(seed))), q = $derived(list[at]), done = $derived(marks.length === list.length && chosen === null), score = $derived(marks.filter(Boolean).length), right = $derived(chosen && chosen === q.right)
  let best = $state(keep())
  function keep(n) { try { if (n !== undefined) localStorage.setItem('best-score', n); return +localStorage.getItem('best-score') || 0 } catch { return n ?? 0 } }
  function answer(o) { if (chosen || done) return; chosen = o; marks = [...marks, o === q.right] }
  function next() { chosen = null; if (at < list.length - 1) at++; else if (score > best) best = keep(score); document.querySelector('.k h1')?.focus({ preventScroll: true }); if (flow) scrollTo({ top: 0 }) }
  function again() { seed = Math.floor(Math.random() * 1e9); at = 0; marks = []; chosen = null }
  const keys = (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; const i = '1234'.includes(e.key) ? +e.key - 1 : LETTERS.indexOf(e.key.toUpperCase()); if (!done && !chosen && i >= 0 && q.options[i]) answer(q.options[i]) }

  // The picture of a question. "who": a figure without its investor. "missing": one star of it is dark. "first": a company and its four candidates.
  const f = $derived(q.kind === 'first' ? null : figure(q.about)), big = $derived(flow ? 1.8 : 1.15)
  const names = $derived.by(() => { if (!f) return []; const own = [...f.has.keys()].sort((a, b) => b.by.size - a.by.size), out = [], taken = [[f.hub.x - 26, f.hub.y - 26, f.hub.x + 26, f.hub.y + 26]]
    for (const s of own) { const px = 17 * big, m = wide(s.name, px, 470), tall = 18 * big; let top = null; for (const gap of [s.size + 9, s.size + 18, s.size + 30, s.size + 44]) for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283, x = s.x + Math.cos(a) * (gap + m / 2), y = s.y + Math.sin(a) * (gap + tall / 2), b = [x - m / 2 - 3, y - tall / 2, x + m / 2 + 3, y + tall / 2]; if (b[0] < CX - R - 40 || b[2] > CX + R + 40 || b[1] < CY - R || b[3] > CY + R) continue
        let c = gap * 0.4 + Math.abs(Math.sin(a)) * 3; for (const o of taken) if (b[0] < o[2] && o[0] < b[2] && b[1] < o[3] && o[1] < b[3]) c += 200; for (const o of own) if (o !== s && o.x > b[0] - 8 && o.x < b[2] + 8 && o.y > b[1] - 8 && o.y < b[3] + 8) c += 90; for (const l of f.lines) for (let t = 0; t <= 1; t += 0.04) { const px = l.a.x + (l.b.x - l.a.x) * t, py = l.a.y + (l.b.y - l.a.y) * t; if (px > b[0] && px < b[2] && py > b[1] && py < b[3]) c += 5 } if (!top || c < top.c) top = { s, x, y, b, c, px } }
      if (top && (top.c < 200 || s === q.right)) { taken.push(top.b); out.push(top) } } return out })
  // The four candidates stand around the company at equal distances, so the drawing gives nothing away.
  const SEATS = [[-190, -150], [190, -150], [-190, 170], [190, 170]], seat = (i) => [CX + SEATS[i][0], CY + SEATS[i][1]], since = (o) => q.about.by.get(o)?.first?.say
  const dust = (() => { const r = random(77); return stars.map((s) => ({ s, o: 0.16 + r() * 0.2 })) })()
  const VERDICT = $derived(score === 8 ? 'A perfect sky.' : score >= 6 ? 'You know these skies.' : score >= 3 ? 'A good start.' : 'The night is young.')
  const ARC = Array.from({ length: 8 }, (_, i) => { const a = Math.PI * (1.06 + (i / 7) * 0.88); return [CX + Math.cos(a) * 250, CY + 105 + Math.sin(a) * 215 + (i % 2 ? 34 : 0)] })
  if (import.meta.env.DEV) window.game = { q: () => q, right: () => q.right.name, options: () => q.options.map((o) => o.name), answer: (n) => answer(q.options.find((o) => o.name === n)), start: (n) => { again(); seed = n }, done: () => done }
</script>

<svelte:window onkeydown={keys} />
<Stage haze={0.9} page="play">
  <h1 tabindex="-1">{#if done}You found {score} of {list.length}.{:else if q.kind === 'who'}Whose constellation is this?{:else if q.kind === 'missing'}Which star is missing?{:else}Who came first?{/if}</h1>
  <p class="g-ask">{#if done}{VERDICT}{:else if q.kind === 'who'}One investor backs all {q.about.backs.size} of these companies.{:else if q.kind === 'missing'}{q.about.name} backs {q.about.backs.size} companies on record. One of them has gone dark.{:else}Four investors in {q.about.name}. Whose money is on record earliest?{/if}</p>

  {#key `${seed} ${at} ${done}`}<svg class="g-sky" viewBox={flow ? `${CX - R - 46} ${CY - R - 10} ${2 * R + 92} ${2 * R + 20}` : '0 0 1600 900'} width={flow ? null : 1600} height={flow ? null : 900} role="img" aria-label={done ? `${score} of ${list.length} stars lit` : f ? `A constellation of ${[...f.has.keys()].filter((s) => chosen || q.kind !== 'missing' || s !== q.right).map((s) => s.name).join(', ')}` : `${q.about.name} and four of its investors`}>
    <defs><radialGradient id="g-d" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={R + 40}><stop stop-color="#1a2b50" stop-opacity=".5" /><stop offset=".8" stop-color="#0a1428" stop-opacity=".3" /><stop offset="1" stop-color="#0a1428" stop-opacity="0" /></radialGradient>{#each [['g', GOLD], ['r', GREEN], ...KINDS.map((g, i) => [i, tone(g)])] as [k, c]}<radialGradient id="g-{k}"><stop stop-color="#fff" /><stop offset=".15" stop-color={c} stop-opacity=".9" /><stop offset=".42" stop-color={c} stop-opacity=".28" /><stop offset="1" stop-color={c} stop-opacity="0" /></radialGradient>{/each}</defs>
    <circle cx={CX} cy={CY} r={R + 40} fill="url(#g-d)" />{#if !flow}<circle cx={CX} cy={CY} r={R + 20} fill="none" stroke="#f1cd8a" stroke-dasharray="1.5 7" opacity=".6" />{/if}
    {#if done}{@const lit = ARC.filter((_, i) => marks[i])}{#if lit.length > 1}<path class="g-line" d="M{lit.map((p) => p.join(' ')).join('L')}" pathLength="1" stroke={GOLD} stroke-width="2" />{/if}
      {#each ARC as [x, y], i}{#if marks[i]}<g class="g-in" style:--at="{i * 130}ms"><circle cx={x} cy={y} r="40" fill="url(#g-g)" /><path d={spark(x, y, 21)} fill="#fff6df" /></g>{:else}<circle cx={x} cy={y} r="5" fill="none" stroke="#a9b4c8" />{/if}{/each}<text class="g-score" x={CX} y={CY + 124}>{score}</text><text class="g-of" x={CX} y={CY + 168}>of {list.length} stars lit{best ? `, your best is ${best}` : ''}</text>
    {:else if f}{#each dust as { s, o }}{#if !f.has.has(s)}<circle cx={s.x} cy={s.y} r="1.4" fill="#cfe0ff" opacity={o} />{/if}{/each}
      {#each f.lines as l, i}{@const dark = q.kind === 'missing' && !chosen && (l.a === q.right || l.b === q.right)}<path class="g-line" style:--at="{l.from * 900}ms" d="M{l.a.x} {l.a.y}L{l.b.x} {l.b.y}" pathLength="1" stroke={dark ? '#a9b4c8' : GOLD} stroke-width={dark ? 1 : 1.9} opacity={dark ? 0.55 : 0.85} />{/each}
      {#each f.has.keys() as s (s.id)}{@const gone = q.kind === 'missing' && s === q.right}{#if gone && !chosen}<circle cx={s.x} cy={s.y} r={14 * big} fill="#0a1120" stroke={GOLD} stroke-dasharray="3 4" /><text class="g-what" x={s.x} y={s.y + 7 * big} style:font-size="{21 * big}px">?</text>{:else}<circle cx={s.x} cy={s.y} r={s.size * 4 + (gone ? 22 : 8)} fill="url(#g-{gone ? 'r' : KINDS.indexOf(s.g)})" /><circle cx={s.x} cy={s.y} r={s.size * 0.8 + 1.2} fill="#fff" />{/if}{/each}
      {#each names as n (n.s.id)}{#if chosen || !(q.kind === 'missing' && n.s === q.right)}<text class="g-name" x={n.x} y={n.y + 5 * big} style:font-size="{n.px}px" fill={n.s === q.right ? GREEN : '#fffaf0'}>{n.s.name}</text>{/if}{/each}
      {@const known = q.kind === 'missing' || chosen}<circle cx={f.hub.x} cy={f.hub.y} r={known ? 48 : 40} fill="url(#g-{q.kind === 'who' && chosen ? 'r' : 'g'})" opacity={known ? 1 : 0.55} />{#if known}<path d={spark(f.hub.x, f.hub.y, 25, 0.1)} fill="#fffaf0" />{:else}<circle cx={f.hub.x} cy={f.hub.y} r={17 * big} fill="#0a1120" stroke={GOLD} /><text class="g-what" x={f.hub.x} y={f.hub.y + 9 * big} style:font-size="{26 * big}px">?</text>{/if}
    {:else}{#each q.options as o, i (o.id)}{@const [x, y] = seat(i)}{@const win = chosen && o === q.right}<path class="g-line" style:--at="{i * 120}ms" d="M{CX} {CY + 10}L{x} {y}" pathLength="1" stroke={win ? GREEN : GOLD} stroke-width={win ? 2.6 : 1.4} opacity={chosen && !win ? 0.3 : 0.8} /><circle cx={x} cy={y} r={win ? 58 : 40} fill="url(#g-{win ? 'r' : 'g'})" opacity={chosen && !win ? 0.4 : 0.9} /><path d={spark(x, y, win ? 26 : 19)} fill="#fffaf0" /><text class="g-name" {x} y={y + (i < 2 ? -46 : 60)} style:font-size="{19 * (flow ? 1.45 : 1.1)}px" fill={win ? GREEN : '#fffaf0'}>{short(o.name)}</text>{#if chosen}<text class="g-when" {x} y={y + (i < 2 ? -46 - 26 * (flow ? 1.45 : 1.1) : 60 + 24 * (flow ? 1.45 : 1.1))} style:font-size="{17 * (flow ? 1.6 : 1.1)}px">{since(o)}</text>{/if}{/each}
      <circle cx={CX} cy={CY + 10} r="62" fill="#0a1120" stroke={tone(q.about.g)} stroke-width="1.5" /><g transform="translate({CX - 30} {CY - 20})"><Mark id={q.about.id} size={60} color={tone(q.about.g)} /></g>{/if}
  </svg>{/key}
  {#if !flow}<Nav page="play" />{/if}

  <div class="g-count">{#each list as _, i}<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">{#if marks[i]}<path d={spark(12, 12, 11)} fill={GOLD} />{:else}<circle cx="12" cy="12" r={i === at && !done ? 6 : 3.5} fill={marks[i] === false ? ROSE : 'none'} stroke={marks[i] === false ? ROSE : i === at ? GOLD : '#a9b4c8'} stroke-width="1.4" />{/if}</svg>{/each}<span>{done ? 'Finished' : `Question ${at + 1} of ${list.length}`}</span></div>

  <section class="g-side">
    {#if done}<p class="g-told">Every question comes from the records behind this site, and each game picks new ones.</p><button class="k-pill k-main g-next" onclick={again}>Play again</button><p class="g-links"><a class="k-link" href="#/">Study the star chart</a><a class="k-link" href="#/connect">Connect two names</a><a class="k-link" href="#/time">Watch the money arrive</a></p>
    {:else}<ul class="g-options">{#each q.options as o, i (o.id)}<li class={[chosen && o !== chosen && o !== q.right && 'g-rest']}><button class={[chosen && o === q.right && 'g-yes', chosen === o && o !== q.right && 'g-no']} aria-disabled={!!chosen} onclick={() => answer(o)}><b>{LETTERS[i]}</b><Mark id={o.id} size={22} /><span>{short(o.name)}</span>{#if chosen && o === q.right}<em>Right</em>{:else if chosen === o}<em>Not this one</em>{/if}</button></li>{/each}</ul>
      <div aria-live="polite">{#if chosen}<p class="g-told"><b style:color={right ? GREEN : ROSE}>{right ? 'Yes.' : 'Not quite.'}</b> {q.kind === 'who' ? `This is ${q.about.name}.` : q.kind === 'missing' ? `${q.about.name} also backs ${q.right.name}.` : `${q.right.name} is on record first, in ${q.tie.first.say}.`}</p>{/if}</div>
      {#if chosen}<button class="k-pill k-main g-next" onclick={next}>{at < list.length - 1 ? 'Next question' : 'See your sky'}</button><div class="k-scroll g-proof"><h2>{short(q.tie.a.name)} in {q.tie.b.name}</h2><Records tie={q.tie} most={1} first={q.kind === 'first' ? q.tie.opening : null} /></div>{/if}{/if}
  </section>
</Stage>

<style>
  h1 { position: absolute; left: 72px; right: 72px; top: 92px; text-align: center; font-size: 54px; line-height: 60px; outline: none !important; } .g-ask { position: absolute; left: 72px; right: 72px; top: 156px; text-align: center; font-size: 21px; font-style: italic; color: #e6decf; }
  :global(.k-stage) .g-sky { left: -230px; top: 22px; }
  .g-count { position: absolute; left: 1000px; top: 236px; width: 510px; display: flex; align-items: center; gap: 9px; } .g-count span { margin-left: auto; font-size: 17px; font-style: italic; color: var(--dim); }
  .g-side { position: absolute; left: 1000px; top: 282px; width: 510px; height: 590px; display: flex; flex-direction: column; }
  .g-options button { display: flex; align-items: center; gap: 16px; width: 100%; min-height: 56px; margin-bottom: 10px; padding: 0 20px 0 14px; border: 1px solid #c9d6ea55; border-radius: 28px; background: #070d18b8; font-size: 21px; line-height: 24px; transition: border-color .15s, box-shadow .15s, opacity .2s; } .g-options button:hover:not([aria-disabled='true']) { border-color: var(--gold); box-shadow: 0 0 20px -5px var(--gold); } .g-options b { flex: none; width: 30px; height: 30px; display: grid; place-items: center; border-radius: 50%; background: #ffffff14; font-size: 16px; font-weight: 500; } .g-options span { flex: 1; } .g-options em { font-size: 17px; }
  .g-options [aria-disabled='true'] { cursor: default; opacity: .5; } .g-options .g-yes, .g-options .g-no { opacity: 1; border-color: #8df0b4; box-shadow: 0 0 24px -6px #8df0b4; } .g-yes em { color: #8df0b4; } .g-options .g-no { border-color: var(--rose); box-shadow: none; } .g-no em { color: var(--rose); }
  .g-told { margin: 8px 4px 14px !important; font-size: 21px; } .g-told b { font-weight: 500; } .g-next { align-self: flex-start; min-width: 200px; } .g-proof { flex: 1; min-height: 0; margin-top: 18px; padding: 14px 10px 0 4px; border-top: 1px solid var(--hair); } h2 { margin-bottom: 6px !important; font-size: 20px; font-style: italic; color: #e9dcc4; } .g-links { display: grid; justify-items: start; gap: 12px; margin-top: 30px !important; font-size: 19px; }
  text { text-anchor: middle; } .g-name { font-weight: 470; paint-order: stroke; stroke: #050a13d8; stroke-width: 4px; stroke-linejoin: round; } .g-when { font-style: italic; fill: #e6decf; } .g-what { font-weight: 500; fill: #ffe2a8; } .g-score { font-size: 150px; font-weight: 400; fill: #ffe9bd; font-variant-numeric: lining-nums; } .g-of { font-size: 24px; font-style: italic; fill: #d8cfbf; font-variant-numeric: lining-nums; }
  .g-line { fill: none; stroke-linecap: round; stroke-dasharray: 1; animation: draw .7s var(--at, 0ms) linear backwards; } .g-in { animation: in .5s var(--at) backwards; } @keyframes draw { from { stroke-dashoffset: 1; } } @keyframes in { from { opacity: 0; } }
  :global(.k-flow) { :is(h1, .g-ask, .g-count, .g-side) { position: static; width: auto; height: auto; text-align: left; } .g-ask { margin-top: 8px; font-size: 18px; } .g-sky { width: calc(100% + 16px); height: auto; max-height: 46svh; margin: 6px -8px 0; } .g-count { margin: 10px 0 12px; gap: 4px; } .g-count svg { width: 20px; } .g-told { margin-top: 6px !important; } .g-next { align-self: stretch; } .g-proof { flex: none; } .g-rest { display: none; } .g-of { font-size: 34px; } }
</style>
