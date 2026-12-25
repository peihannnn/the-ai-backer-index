<script lang="ts">
  // What the index holds, how it was made, and what it can't tell you.
  import { collectedOn, coverage, repeatsIn } from './lib/coverage.ts'
  import type { Atlas } from './lib/types.ts'
  let { atlas }: { atlas: Atlas } = $props()
  const c = $derived(coverage(atlas)), s = $derived(atlas.stats), repeats = $derived(repeatsIn(s)), n = (v: number) => v.toLocaleString('en-US')
</script>

<section aria-labelledby="coverage-title">
  <h2 id="coverage-title">What the index covers, and what it can’t tell you</h2>
  <dl><div><dt>companies with investors on record</dt><dd>{n(c.companies)}</dd></div><div><dt>investors on record</dt><dd>{n(c.investors)}</dd></div><div><dt>investment records, each with its source</dt><dd>{n(c.records)}</dd></div></dl>
  <div class="halves">
    <div><h3>How deep the records go</h3><p class="reading">Companies by number of investors on record. One mark is one company.</p>
      <ul>{#each c.depth as g (g.label)}<li><span>{g.label}<span class="sr">{g.label === '1' ? ' investor' : ' investors'}</span></span><span class="marks" aria-hidden="true">{#each { length: g.companies } as _, i (i)}<i></i>{/each}</span><b>{g.companies}<span class="sr">{g.companies === 1 ? ' company' : ' companies'}</span></b></li>{/each}</ul></div>
    <div class="method"><h3>How the records were made</h3>
      <p>Collected on {collectedOn(s)}. Rules searched Wikipedia for sentences that name two companies, and an AI model then read all {n(s.reviewed)} matches: {n(s.rejected)} were rejected{#if repeats}, {n(repeats)} {repeats === 1 ? 'was a duplicate' : 'were duplicates'}{/if} and {n(s.kept)} were kept, {n(s.relabelled)} of them after a correction. Another {n(s.named)} records come from investors named in those quotes, and {n(s.manual)} were found by hand or listed by Wikidata. These figures cover every kind of tie, not only investments.</p>
      <p>A missing name means we found no record. It doesn’t prove there was no investment. A line shows that someone invested, not how much.</p>
      <p><a href="#/about">Read the full method</a></p></div>
  </div>
</section>

<style>
  section { margin: 112px 0 88px; padding-top: 24px; border-top: 1px solid var(--ink); }
  h2 { max-width: 17em; font: 460 38px/1.1 Newsreader, 'Newsreader Backup', Georgia, serif; letter-spacing: -0.02em; text-wrap: balance; } h3 { font: 500 22px/28px Newsreader, 'Newsreader Backup', Georgia, serif; letter-spacing: 0; }
  dl { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 32px; border-block: 1px solid var(--rule); }
  dl div { display: flex; flex-direction: column-reverse; justify-content: flex-end; padding: 18px 24px 18px 0; } dl div + div { padding-left: 24px; border-left: 1px solid var(--rule); }
  dd { font: 460 62px/1 Newsreader, 'Newsreader Backup', Georgia, serif; letter-spacing: -0.02em; font-variant-numeric: lining-nums; } dt { margin-top: 6px; font-size: 15px; line-height: 21px; color: var(--muted); }
  .halves { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 520px); gap: 88px; margin-top: 36px; }
  .reading { font-size: 14px; color: var(--muted); }
  ul { margin-top: 12px; } li { display: grid; grid-template-columns: 92px 1fr 32px; align-items: center; min-height: 34px; border-bottom: 1px solid var(--rule); font-size: 15px; } li b { font-weight: 550; text-align: right; font-variant-numeric: tabular-nums; }
  .marks { display: flex; gap: min(7px, 1.1%); } i { width: 1.5px; height: 15px; background: var(--ink); }
  .method p { margin-top: 10px; font: 420 18px/27px Newsreader, 'Newsreader Backup', Georgia, serif; } a { text-decoration-thickness: 1px; text-underline-offset: 4px; } a:hover { text-decoration-thickness: 2px; }
  @media (max-width: 1180px) { .halves { gap: 48px; } }
  @media (max-width: 899px) {
    section { margin: 72px 0 56px; } h2 { font-size: 28px; } .marks { gap: 3px; } i { width: 1px; } .halves { display: block; } .method { margin-top: 36px; } .method a { display: inline-block; padding: 9px 0; }
    dl { display: block; margin-top: 22px; } dl div, dl div + div { display: grid; grid-template-columns: 104px 1fr; align-items: center; padding: 12px 0; border-left: 0; } dl div + div { border-top: 1px solid var(--rule); } dd { grid-row: 1; font-size: 44px; } dt { grid-column: 2; margin: 0; }
  }
</style>
