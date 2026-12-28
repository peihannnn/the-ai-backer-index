<script>
  import { pointed } from './view.svelte.js'
  // One company of the pair: its logo and name, and a searchable list with the closest matches first.
  import Mark from './Mark.svelte'
  let { pair, side, width = '212px' } = $props()
  let on = $state(false), typed = $state(''), at = $state(0)
  const me = $derived(pair[side]), other = $derived(pair[side === 'a' ? 'b' : 'a']), plain = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '')
  const found = $derived.by(() => { if (!on) return []; const q = plain(typed).trim(); return pair.companies.filter((c) => c !== me && c !== other && (!q || plain(c.full).split(' ').some((_, i, all) => all.slice(i).join(' ').startsWith(q)))).map((c) => ({ c, n: [...c.by.keys()].filter((i) => other.by.has(i)).length })).sort((p, q) => q.n - p.n || q.c.by.size - p.c.by.size).slice(0, 8) })
  function take(x) { if (!x) return; on = false; typed = ''; document.activeElement?.blur(); if (side === 'a') pair.choose(x.c, pair.b); else pair.choose(pair.a, x.c) }
  function typing(e) { e.stopPropagation(); if (e.key === 'ArrowDown') { at = Math.min(at + 1, found.length - 1); e.preventDefault() } else if (e.key === 'ArrowUp') { at = Math.max(at - 1, 0); e.preventDefault() } else if (e.key === 'Enter') take(found[at]); else if (e.key === 'Escape') e.currentTarget.blur() }
</script>
<div class="k-pick" style:width={width} style:--c={side === 'a' ? 'var(--rose)' : 'var(--blue)'}>
  <i><Mark id={me.id} size={26} color="var(--c)" /></i>
  <input value={on ? typed : me.name} placeholder={me.name} onfocus={() => { on = true; typed = ''; at = 0 }} onblur={() => (on = false)} oninput={(e) => { typed = e.currentTarget.value; at = 0 }} onkeydown={typing} role="combobox" aria-label={side === 'a' ? 'First company' : 'Second company'} aria-expanded={on} aria-controls="k-found-{side}" aria-activedescendant={on && found[at] ? `k-${side}${at}` : undefined} />
  <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5" /></svg>
  {#if on}<ul id="k-found-{side}" role="listbox">{#each found as x, i (x.c.id)}<li id="k-{side}{i}" role="option" aria-selected={i === at} onpointerdown={(e) => { e.preventDefault(); take(x) }} onpointerenter={pointed(() => (at = i))}><Mark id={x.c.id} size={18} color="var(--c)" /><span>{x.c.name}</span><small>{x.n ? `${x.n} shared` : 'none shared'}</small></li>{:else}<li class="k-none">No company by that name on record</li>{/each}</ul>{/if}
</div>
<style>
  .k-pick { position: relative; } i { position: absolute; left: 17px; top: 10px; pointer-events: none; } .k-pick > svg { position: absolute; right: 16px; top: 20px; pointer-events: none; }
  input { width: 100%; height: 47px; box-sizing: border-box; padding: 2px 34px 0 58px; border: 1px solid #c9d6ea66; border-radius: 12px; background: #070d18b8; color: var(--cream); font: 440 19px 'Atlas Serif', Georgia, serif; text-overflow: ellipsis; cursor: pointer; transition: border-color .2s, box-shadow .2s; } input:hover, input:focus { border-color: var(--c); box-shadow: 0 0 18px -4px var(--c); } input:focus { cursor: text; outline: none !important; } input::placeholder { color: var(--cream); opacity: .45; }
  ul { position: absolute; z-index: 9; top: 54px; right: 0; width: max(100%, 310px); max-width: calc(100vw - 36px); padding: 7px !important; box-sizing: border-box; border: 1px solid #c9d6ea55; border-radius: 12px; background: #0a1220f7; box-shadow: 0 20px 50px #000c; } li { display: flex; align-items: center; gap: 11px; min-height: 36px; padding: 0 10px; border-radius: 7px; cursor: pointer; } li[aria-selected='true'] { background: #ffffff17; } li span { flex: 1; } small { font-size: 14.5px; color: var(--dim); } .k-none { color: var(--dim); cursor: default; }
</style>
