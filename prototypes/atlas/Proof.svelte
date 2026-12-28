<script>
  // What we hold on one investor's money in the two companies: the words, and where they were printed.
  let { pair, of } = $props()
  const best = (records) => records.toReversed().sort((p, q) => !!(q.roundId || q.round) - !!(p.roundId || p.round)).slice(0, 2)
</script>
{#each ['a', 'b'] as g}{@const tie = pair[g].by.get(of.i)}{#if tie}<section>
  <h3 style:color={g === 'a' ? 'var(--rose)' : 'var(--blue)'}>{tie.b.name} <small>{of[g].say}</small></h3>{#if tie.caveat}<p class="k-caveat">{tie.caveat}</p>{/if}
  {#each best(tie.records) as r}{#if r.quote}<blockquote>“{r.quote}”</blockquote>{:else}<p>Our note: {r.note}{r.year && !r.note.includes(r.year) ? ` (${r.year})` : ''}</p>{/if}<p class="k-src">{#each pair.data.sourceOf(r) as q, i}{i ? ' · ' : ''}<a href={q.url} target="_blank" rel="noreferrer">{q.name}</a>{q.date ? `, ${q.date}` : ''}{/each}</p>{/each}</section>{/if}{/each}
<style>
  section + section { margin-top: 18px; } h3 { margin-bottom: 7px !important; font-size: 21px; font-style: italic; } small { margin-left: 8px; font-size: 15.5px; color: var(--dim); font-style: normal; letter-spacing: 0; } blockquote { margin: 0; padding: 0; border: 0; font: 420 17px/1.45 'Atlas Serif', Georgia, serif; color: var(--cream); }
  .k-src { margin: 4px 0 12px; font-size: 14.5px; line-height: 1.4; color: var(--dim); } .k-src a { color: #bcd6ff; text-underline-offset: 3px; } .k-caveat { display: inline-block; margin-bottom: 6px; padding: 1px 10px; border: 1px dashed #ffd58788; border-radius: 10px; font-size: 14.5px; color: var(--gold); }
</style>
