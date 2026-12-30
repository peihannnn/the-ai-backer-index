<script>
  // Connect: the shortest chain of real ties between any two names. The address holds it: #/connect/<from>/<to>?only=money&route=2&step=1
  import Stage from './Stage.svelte'
  import Mark from './Mark.svelte'
  import Finder from './Finder.svelte'
  import Records from './Records.svelte'
  import { plainName, proofOf, routes, sayTie, stepsFrom, web, word } from './data.js'
  import { GOLD, BLUE, count, random, short, spark, wide, wrap } from './draw.svelte.js'
  import { flows, pointed } from './view.svelte.js'
  let { atlas, evidence, from, to, query } = $props()
  const LILAC = '#c3a5ff', flow = $derived(flows())
  // svelte-ignore state_referenced_locally
  const webs = { all: web(atlas), money: web(atlas, true) }
  const money = $derived(query.only === 'money'), near = $derived(money ? webs.money : webs.all), a = $derived(atlas.byId.get(from)), b = $derived(atlas.byId.get(to))
  const names = $derived([...near.keys()].map((id) => atlas.byId.get(id))), all = $derived(routes(near, from, to)), which = $derived(Math.min(all.length - 1, Math.max(0, (+query.route || 1) - 1))), path = $derived(all[which] ?? [])
  const hops = $derived(path.slice(1).map((id, i) => { const ties = near.get(path[i]).get(id); return { i, from: path[i], to: id, ties, ...word(ties[0], path[i]) } }))
  const step = $derived(hops[(+query.step || 0) - 1] ?? null)
  let hot = $state(null)
  const lit = $derived(hot ?? step)
  function go(change) { const now = { from, to, only: money ? 'money' : '', route: which ? which + 1 : '', step: '', ...change }, q = new URLSearchParams(['only', 'route', 'step'].filter((k) => now[k]).map((k) => [k, now[k]])); hot = null; location.hash = `#/connect/${now.from}/${now.to}${q.size ? `?${q}` : ''}` }
  const pick = (change) => go({ route: '', ...change })
  // A surprise is a pair at least four steps apart, with names a reader may know.
  function surprise() { const known = names.filter((c) => c.degree > 1 || c.group !== 'Investors'); for (let t = 0; t < 60; t++) { const p = known[Math.floor(Math.random() * known.length)], far = [...stepsFrom(near, p.id)].filter(([id, n]) => n >= 4 && n < 8 && known.some((c) => c.id === id)); if (far.length) { pick({ from: p.id, to: far[Math.floor(Math.random() * far.length)][0] }); return } } }

  // How far the first name's ties reach.
  const reach = $derived.by(() => { const n = []; for (const d of stepsFrom(near, from).values()) if (d) n[d - 1] = (n[d - 1] ?? 0) + 1; let sum = 0; return n.map((k, i) => ({ i: i + 1, k, sum: (sum += k) })) }), most = $derived(reach.at(-1)?.sum ?? 1)

  // The chain: stars along a gentle wave, a little uneven, the ends larger.
  const spots = $derived.by(() => { const n = path.length, rnd = random([...from + to].reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 3)), x0 = n < 4 ? 440 : 170, gap = (1600 - 2 * x0) / Math.max(1, n - 1); return path.map((id, i) => { const c = atlas.byId.get(id), end = i === 0 || i === n - 1, px = end ? 27 : 21, up = i % 2 === 0; return { c, id, end, x: x0 + i * gap, y: 420 + (n < 3 ? 0 : (up ? 40 : -46)) + (rnd() - 0.5) * 24, r: end ? 25 : 18, up, px, lines: wrap(short(plainName(c)), px, Math.max(130, gap - 20)) } }) })
  const tint = (h) => (h.money ? GOLD : h.ties[0].type === 'people' ? LILAC : BLUE)
  // The words of a tie stand clear of its line, on the outer side of the bend.
  const arrow = (h) => (h.way > 0 ? `${h.say} →` : h.way < 0 ? `← ${h.say}` : h.say)
  const IDEAS = [['tesla', 'mistral-ai'], ['duolingo', 'nvidia'], ['github', 'anthropic'], ['canva', 'waymo'], ['uber', 'hugging-face'], ['figma', 'deepseek']]
  // svelte-ignore state_referenced_locally
  const ideas = IDEAS.filter(([x, y]) => webs.all.has(x) && routes(webs.all, x, y).length)
  if (import.meta.env.DEV) window.connect = { go: (x, y, q) => pick({ from: x, to: y, ...q }), path: () => path, names: () => names.map((c) => c.id) }
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && step) go({ step: '' }) }} />
{#snippet proofs(h)}<div class="c-head"><h2><span style:color={tint(h)}>{plainName(atlas.byId.get(h.from))}</span> and <span style:color={tint(h)}>{plainName(atlas.byId.get(h.to))}</span></h2><button class="k-x" onclick={() => go({ step: '' })} aria-label="Close the evidence"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="1.4" /></svg></button></div>
  <div class="k-scroll c-ties">{#each h.ties as l (l.type + l.from)}<section><h3>{sayTie(atlas, l)}</h3><Records tie={proofOf(atlas, evidence, l)} most={1} /></section>{/each}</div>{/snippet}
{#snippet said()}{#if from === to}Choose two different names.{:else if !path.length}{plainName(a)} and {plainName(b)} are not joined by any chain of {money ? 'investments' : 'ties'} on record.{:else if hops.length === 1}They are directly tied.{:else}<b>{hops.length} steps</b> apart{all.length > 1 ? `, by ${all.length === 24 ? 'at least 24' : all.length} equally short routes` : ', by one shortest route'}.{/if}{/snippet}

<Stage haze={0.8} page="connect">
  {#if !flow}<svg viewBox="0 0 1600 900" width="1600" height="900" role="group" aria-label="{plainName(a)} to {plainName(b)}, {count(hops.length, 'step', 'steps')}">
    <defs>{#each [['m', GOLD], ['d', BLUE], ['p', LILAC]] as [k, c]}<radialGradient id="c-{k}"><stop stop-color="#fff" stop-opacity=".95" /><stop offset=".16" stop-color={c} stop-opacity=".65" /><stop offset=".45" stop-color={c} stop-opacity=".16" /><stop offset="1" stop-color={c} stop-opacity="0" /></radialGradient>{/each}<filter id="c-b" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="5" /></filter></defs>
    {#key path.join()}{#each hops as h (h.i)}{@const p = spots[h.i]}{@const q = spots[h.i + 1]}{@const on = lit?.i === h.i}{@const d = Math.hypot(q.x - p.x, q.y - p.y)}{@const [ux, uy] = [(q.x - p.x) / d, (q.y - p.y) / d]}{@const line = `M${p.x + ux * 30} ${p.y + uy * 30}L${q.x - ux * 30} ${q.y - uy * 30}`}{@const mx = (p.x + q.x) / 2}{@const my = (p.y + q.y) / 2}{@const text = arrow(h)}{@const w = wide(text, 17) + 26}
      <g class="c-hop" data-step={h.i + 1} role="button" tabindex="0" aria-label="{plainName(atlas.byId.get(h.from))} and {plainName(atlas.byId.get(h.to))}: {h.say}. Read the evidence" style:--at="{h.i * 260}ms" opacity={lit && !on ? 0.5 : 1} onpointerenter={pointed(() => (hot = h))} onpointerleave={() => (hot = null)} onclick={() => go({ step: h.i + 1 })} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go({ step: h.i + 1 }) } }}>
        <path class="c-line" d={line} pathLength="1" stroke={tint(h)} stroke-width="9" opacity=".32" filter="url(#c-b)" /><path class="c-line" d={line} pathLength="1" stroke={tint(h)} stroke-width={on ? 3.4 : 2} />{#if h.way}<path class={['c-run', h.way < 0 && 'c-back']} d={line} stroke="#fff" stroke-width="3.2" stroke-linecap="round" />{/if}
        <path d={line} stroke="transparent" stroke-width="44" /><g class="c-tag"><rect x={mx - w / 2} y={my - 17} width={w} height="34" rx="17" fill="#070d18" stroke={tint(h)} stroke-opacity={on ? 1 : 0.55} /><text x={mx} y={my + 5.5} fill={tint(h)}>{text}</text></g></g>{/each}
      {#each spots as s, i (s.id)}{@const k = s.end ? 'm' : 'd'}<a class="c-star" href="#/company/{s.id}" aria-label="{plainName(s.c)}, company profile" style:--at="{i * 260}ms"><g class="c-in"><circle cx={s.x} cy={s.y} r={s.r * 2.7} fill="url(#c-{k})" /><circle cx={s.x} cy={s.y} r={s.r + 4} fill="#0a1120" stroke={s.end ? GOLD : '#cfe0ff'} stroke-width="1.4" /><g transform="translate({s.x - s.r * 0.62} {s.y - s.r * 0.62})"><Mark id={s.id} size={s.r * 1.24} color={s.end ? '#ffe2a8' : '#e4eeff'} /></g>
        {#each s.lines as t, j}<text x={s.x} y={s.up ? s.y + s.r + 38 + j * (s.px + 2) : s.y - s.r - 22 - (s.lines.length - 1 - j) * (s.px + 2)} style:font-size="{s.px}px">{t}</text>{/each}</g></a>{/each}{/key}
  </svg>{/if}

  <h1>How are they connected?</h1>
  <div class="c-picks"><Finder list={names} value={a} label="First name" onpick={(c) => pick({ from: c.id })} /><button class="c-swap" onclick={() => pick({ from: to, to: from })} aria-label="Swap the two names"><svg width="26" height="18" viewBox="0 0 26 18" aria-hidden="true"><path d="M1 5h22l-4-4M25 13H3l4 4" fill="none" stroke="currentColor" stroke-width="1.5" /></svg></button><Finder list={names} value={b} label="Second name" onpick={(c) => pick({ to: c.id })} /></div>
  <p class="c-say" aria-live="polite">{@render said()}</p>

  {#if flow}<ol class="c-chain">{#each path as id, i (id)}{@const h = hops[i]}<li><a class="c-name" href="#/company/{id}"><span style:--c={i === 0 || i === path.length - 1 ? GOLD : '#cfe0ff'}><Mark {id} size={22} color="var(--c)" /></span>{plainName(atlas.byId.get(id))}</a>
      {#if h}<button class="c-tie" style:--c={tint(h)} aria-expanded={step === h} onclick={() => go({ step: step === h ? '' : h.i + 1 })}>{h.way > 0 ? `${h.say} ↓` : h.way < 0 ? `↑ ${h.say}` : h.say}<small>{step === h ? 'Close' : 'Evidence'}</small></button>{#if step === h}<div class="c-panel">{@render proofs(h)}</div>{/if}{/if}</li>{/each}</ol>{/if}

  <div class="c-acts">{#if all.length > 1}<button class="k-pill" onclick={() => go({ route: ((which + 1) % all.length) + 1 })}>Another route <small>{which + 1} of {all.length}</small></button>{/if}<button class="k-pill k-main" onclick={surprise}>Surprise me</button><button class="k-pill" aria-pressed={money} onclick={() => pick({ only: money ? '' : 'money' })}><i class={[money && 'on']}></i>Investments only</button></div>

  {#if !flow && step}<section class="c-panel c-box" aria-live="polite">{@render proofs(step)}</section>
  {:else}<div class="c-foot"><section><h2>How far {plainName(a)} reaches</h2><ul class="c-reach">{#each reach as r (r.i)}<li><span>{count(r.i, 'step', 'steps')}</span><i style:width="{(r.sum / most) * 100}%"></i><b>{r.sum}</b></li>{/each}</ul></section>
    <section><h2>Try one of these</h2><ul class="c-ideas">{#each ideas as [x, y]}<li><button onclick={() => pick({ from: x, to: y, only: '' })}>{plainName(atlas.byId.get(x))}<span>→</span>{plainName(atlas.byId.get(y))}</button></li>{/each}</ul></section>
    <section><h2>Reading the chain</h2><ul class="c-key">{#each [[GOLD, 'An investment'], [BLUE, 'A deal: partner, supplier, owner or buyer'], [LILAC, 'People who moved or founded']] as [c, t]}<li><i style:--c={c}></i>{t}</li>{/each}</ul><p>{flow ? 'Open' : 'Choose'} a link to read its evidence. A missing tie may only be missing from our records.</p></section></div>{/if}
</Stage>

<style>
  h1 { position: absolute; left: 0; right: 0; top: 92px; text-align: center; font-size: 54px; line-height: 60px; } .c-picks { position: absolute; z-index: 5; left: 440px; width: 720px; top: 172px; display: flex; align-items: center; gap: 16px; } .c-swap { flex: none; width: 48px; height: 48px; display: grid; place-items: center; border-radius: 50%; color: #e9dcc4; } .c-swap:hover { background: #ffffff14; color: var(--gold); }
  .c-say { position: absolute; left: 0; right: 0; top: 242px; text-align: center; font-size: 21px; font-style: italic; color: #e6decf; } .c-say b { font-weight: 500; color: var(--gold); }
  .c-acts { position: absolute; left: 0; right: 0; top: 574px; display: flex; justify-content: center; gap: 14px; } .c-acts small { font-size: 15px; color: var(--dim); } .c-acts i { width: 14px; height: 14px; border: 1.5px solid var(--gold); border-radius: 50%; } .c-acts i.on { background: var(--gold); box-shadow: 0 0 12px var(--gold); }
  .c-foot { position: absolute; left: 120px; right: 120px; top: 660px; display: grid; grid-template-columns: 1fr 1.05fr 1fr; gap: 72px; } h2 { font-size: 24px; } .c-foot h2 { margin-bottom: 12px; padding-bottom: 9px; border-bottom: 1px solid var(--hair); }
  .c-reach { max-height: 164px; overflow: auto; scrollbar-width: thin; scrollbar-color: #ffffff2b transparent; } .c-reach li { display: grid; grid-template-columns: 64px 1fr; align-items: center; column-gap: 12px; height: 23px; font-size: 16px; position: relative; padding-right: 42px; } .c-reach i { height: 6px; border-radius: 3px; background: linear-gradient(90deg, #ffd58755, var(--gold)); box-shadow: 0 0 10px -2px var(--gold); } .c-reach b { position: absolute; right: 0; font-weight: 440; font-variant-numeric: lining-nums tabular-nums; }
  .c-ideas { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 18px; } .c-ideas button { min-height: 36px; font-size: 18px; } .c-ideas span { margin: 0 7px; color: var(--gold); } .c-ideas button:hover { color: var(--gold); }
  .c-key li { display: flex; align-items: center; gap: 13px; min-height: 28px; } .c-key i { width: 26px; height: 3px; border-radius: 2px; background: var(--c); box-shadow: 0 0 10px var(--c); } .c-key + p { margin-top: 9px; font-size: 16px; font-style: italic; color: var(--dim); }
  .c-box { position: absolute; left: 230px; width: 1140px; top: 640px; height: 238px; box-sizing: border-box; padding: 18px 26px 0; display: flex; flex-direction: column; border: 1px solid var(--hair); border-radius: 18px; background: #0a1220e8; animation: in .3s; } .c-head { display: flex; justify-content: space-between; align-items: flex-start; } .c-box .c-ties { flex: 1; min-height: 0; } .c-ties section + section { margin-top: 16px; padding-top: 14px; border-top: 1px solid #ffffff22; } h3 { margin: 6px 0 4px !important; font-size: 19px; font-style: italic; color: #e9dcc4; }
  /* The sources stand beside the quotation, so that they are in sight before anything scrolls. */
  .c-box :global(article) { display: grid; grid-template-columns: 1fr 380px; column-gap: 44px; } .c-box :global(article > div) { display: flex; flex-direction: column; } .c-box :global(.k-cite) { order: -1; margin-top: 0 !important; }
  .c-hop { cursor: pointer; transition: opacity .2s; } .c-hop > path { fill: none; } .c-hop:focus-visible { outline: none !important; } .c-hop:focus-visible rect { stroke-width: 3; stroke-opacity: 1; } .c-line { stroke-dasharray: 1; animation: draw .5s var(--at) linear backwards; } .c-run { stroke-dasharray: .1 38; animation: run 2.4s linear infinite, in .4s calc(var(--at) + .5s) backwards; opacity: .75; } .c-back { animation-direction: reverse, normal; } .c-tag, .c-in { animation: in .5s var(--at) backwards; } text { text-anchor: middle; font-weight: 460; } .c-star text { fill: var(--cream); } .c-tag text { font-size: 17px; font-style: italic; } .c-star:hover text { fill: var(--gold); }
  @keyframes draw { from { stroke-dashoffset: 1; } } @keyframes run { to { stroke-dashoffset: -38.1; } } @keyframes in { from { opacity: 0; } }
  :global(.k-flow) { .k-x { display: none; } :is(h1, .c-picks, .c-say, .c-acts, .c-foot) { position: static; width: auto; } h1, .c-say { text-align: left; } .c-picks { position: relative; inset: 0; z-index: 3; flex-direction: column; gap: 4px; margin-top: 18px; } .c-swap { transform: rotate(90deg); width: 44px; height: 44px; } .c-say { margin-top: 16px; }
    .c-chain { margin: 18px 0 0; padding: 0; list-style: none; } .c-name { display: flex; align-items: center; gap: 14px; min-height: 48px; font-size: 21px; line-height: 25px; text-decoration: none; } .c-name span { flex: none; display: grid; place-items: center; width: 42px; height: 42px; border: 1.4px solid var(--c); border-radius: 50%; background: #0a1120; box-shadow: 0 0 20px -4px var(--c); }
    .c-tie { display: flex; align-items: center; justify-content: space-between; width: calc(100% - 21px); min-height: 50px; margin-left: 21px; padding: 0 0 0 34px; border-left: 2px solid var(--c); font-size: 17px; font-style: italic; color: var(--c); } .c-tie small { font-size: 15px; font-style: normal; color: var(--dim); text-decoration: underline; text-underline-offset: 3px; } .c-panel { margin-left: 21px; padding: 4px 0 14px 34px; border-left: 2px solid #ffffff30; } .c-head h2 { font-size: 21px; }
    .c-acts { flex-wrap: wrap; justify-content: flex-start; margin-top: 24px; } .c-foot { display: flex; flex-direction: column; gap: 34px; margin-top: 40px; } .c-reach { max-height: none; } .c-reach li { height: 30px; } .c-ideas { grid-template-columns: 1fr; } .c-ideas button { min-height: 46px; } }
</style>
