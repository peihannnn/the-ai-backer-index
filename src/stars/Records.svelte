<script>
  // The words we hold on one tie, what they say about money, and where they were printed.
  import { partOf, sourcesOf } from '../lib/explore.js'
  let { tie, most = 2, first = null } = $props()
  // A record that a link or a question is about comes before the one that opens first elsewhere.
  const list = $derived(tie.read().toSorted((p, q) => (q.e === first) - (p.e === first)))
  let all = $state(false)
  $effect.pre(() => { void tie; all = false })
  const sum = (x) => [x.value, x.terms].filter(Boolean).join(' ')
</script>
<div class="k-proof">{#if tie.caveat}<p class="k-caveat">{tie.caveat}</p>{/if}
  {#each all ? list : list.slice(0, most) as r (r.key)}<article>
    <div>{#if r.date || r.status}<p class="k-when">{[r.date, r.status].filter(Boolean).join(' · ')}</p>{/if}
    {#if r.e.quote}<blockquote>“{r.e.quote}”</blockquote>{:else}<p>Our note: {r.e.note}</p>{/if}</div>
    <div>{#if r.e.type === 'investment' && (r.figures || r.contribution)}<dl><div><dt>Its part</dt><dd title={r.contribution ? null : r.gap.why}>{partOf(r)}</dd></div>{#if r.total}<div><dt>Round size</dt><dd>{sum(r.total)}</dd></div>{/if}{#if r.valuation}<div><dt>Valuation</dt><dd>{sum(r.valuation)}</dd></div>{/if}</dl>{/if}
    {#each r.says as s}<p class="k-src">{s}</p>{/each}
    <p class="k-src k-cite">{#each sourcesOf(r.e).slice(0, 4) as q, i}{i ? ' · ' : ''}<a href={q.url} target="_blank" rel="noreferrer">{q.name}</a>{q.date ? `, ${q.date}` : ''}{#if q.archive}{' '}(<a href={q.archive} target="_blank" rel="noreferrer">archived copy</a>){/if}{/each}</p></div></article>{/each}
  {#if list.length > most && !all}<button class="k-link" onclick={() => (all = true)}>Show {list.length - most} more {list.length - most === 1 ? 'record' : 'records'}</button>{/if}</div>
<style>
  article + article { margin-top: 14px; padding-top: 12px; border-top: 1px solid #ffffff1f; } .k-when { margin-bottom: 3px; font-size: 16px; color: var(--gold); font-variant-numeric: lining-nums; }
  dl { display: flex; flex-wrap: wrap; gap: 6px 20px; margin: 9px 0 6px; padding: 0; } dl div { display: grid; } dt { font-size: 16px; font-style: italic; color: var(--dim); } dd { margin: 0; font-size: 17px; line-height: 21px; font-variant-numeric: lining-nums; }
</style>
