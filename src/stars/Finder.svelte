<script>
  import { pointed } from './view.svelte.js'
  // A name on Connect, and a search box to change it. Every company and investor with a tie is in the list.
  import Mark from './Mark.svelte'
  import { plainName } from './data.js'
  let { list, value, label, tone = 'var(--gold)', onpick } = $props()
  const uid = $props.id()
  let on = $state(false), typed = $state(''), at = $state(0)
  const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '')
  const found = $derived.by(() => { if (!on) return []; const q = plain(typed).trim(); return list.filter((c) => c !== value).map((c) => ({ c, k: !q ? 0 : Math.min(...c.names.concat(c.name).map((n) => (plain(n).startsWith(q) ? 0 : plain(n).includes(` ${q}`) ? 1 : 9))) })).filter((x) => x.k < 9).sort((a, b) => a.k - b.k || b.c.degree - a.c.degree).slice(0, 8).map((x) => x.c) })
  function take(c) { if (!c) return; on = false; typed = ''; document.activeElement?.blur(); onpick(c) }
  function typing(e) { e.stopPropagation(); if (e.key === 'ArrowDown') { at = Math.min(at + 1, found.length - 1); e.preventDefault() } else if (e.key === 'ArrowUp') { at = Math.max(at - 1, 0); e.preventDefault() } else if (e.key === 'Enter') take(found[at]); else if (e.key === 'Escape') e.currentTarget.blur() }
</script>
<div class="f" style:--c={tone}><i><Mark id={value.id} size={26} color="var(--c)" /></i>
  <input value={on ? typed : plainName(value)} placeholder={plainName(value)} onfocus={() => { on = true; typed = ''; at = 0 }} onblur={() => (on = false)} oninput={(e) => { typed = e.currentTarget.value; at = 0 }} onkeydown={typing} role="combobox" aria-label={label} aria-expanded={on} aria-controls={uid} aria-activedescendant={on && found[at] ? `${uid}-${at}` : undefined} />
  <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5" /></svg>
  {#if on}<ul id={uid} role="listbox">{#each found as c, i (c.id)}<li id="{uid}-{i}" role="option" aria-selected={i === at} onpointerdown={(e) => { e.preventDefault(); take(c) }} onpointerenter={pointed(() => (at = i))}><Mark id={c.id} size={18} color="var(--c)" /><span>{plainName(c)}</span><small>{c.group === 'Investors' ? 'investor' : c.group}</small></li>{:else}<li class="none">Nobody by that name on record</li>{/each}</ul>{/if}</div>
<style>
  .f { position: relative; width: 100%; } i { position: absolute; left: 19px; top: 13px; pointer-events: none; } .f > svg { position: absolute; right: 18px; top: 23px; pointer-events: none; }
  input { width: 100%; height: 52px; box-sizing: border-box; padding: 2px 38px 0 60px; border: 1px solid #c9d6ea66; border-radius: 26px; background: #070d18b8; color: var(--cream); font: 440 21px 'Atlas Serif', Georgia, serif; text-overflow: ellipsis; cursor: pointer; transition: border-color .2s, box-shadow .2s; } input:hover, input:focus { border-color: var(--c); box-shadow: 0 0 18px -4px var(--c); } input:focus { cursor: text; outline: none !important; } input::placeholder { color: var(--cream); opacity: .45; }
  ul { position: absolute; z-index: 9; top: 60px; left: 0; right: 0; padding: 7px !important; border: 1px solid #c9d6ea55; border-radius: 14px; background: #0a1220f7; box-shadow: 0 20px 50px #000c; } li { display: flex; align-items: center; gap: 11px; min-height: 40px; padding: 0 10px; border-radius: 7px; cursor: pointer; line-height: 20px; } li[aria-selected='true'] { background: #ffffff17; } li span { flex: 1; } small { font-size: 14.5px; color: var(--dim); } .none { color: var(--dim); cursor: default; }
</style>
