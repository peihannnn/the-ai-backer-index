<script>
  // One relationship on a profile, and how we know it. It opens under the name that was chosen.
  // What each record says about money comes from lib/explore.js, as on Explore and Compare.
  import { claimOf, openingRecord, partOf, readLink, sameAs, sourcesOf, termsAndSince } from './lib/explore.js'
  import { doubtsIn, onExplore } from './lib/profile.ts'
  import { across, lineOf, oneWay } from './lib/ties.ts'
  import { shortName } from './lib/world.js'
  import EvidenceWait from './EvidenceWait.svelte'
  import TieGlyph from './TieGlyph.svelte'
  let { atlas, evidence, evidenceState, onretry, id, link, links, record = null, onrecord, onlook, onclose } = $props()
  const list = $derived(evidence ? readLink(atlas, evidence, link) : []), found = $derived(record ? list.find((r) => r.key === record) : null)
  const now = $derived(found ?? (evidence ? list.find((r) => r.key === openingRecord(atlas, evidence, link).key) : null)), item = $derived(now?.e)
  const cash = $derived(link.type === 'investment'), other = $derived(across(link, id)), twins = $derived(now ? sameAs(list, now) : { same: [], unsure: [] })
  const say = (names) => new Intl.ListFormat('en').format([...new Set(names)]), dates = (rs) => say(rs.map((r) => r.brief ?? 'undated'))
  const doubts = $derived(now ? doubtsIn(atlas, evidence, item) : [])
  // Everything that limits what the words prove stands beside them.
  const notes = $derived(!now ? [] : [
    item.reported && 'Press report, not confirmed by the companies.',
    doubts.length && `This sentence also names ${say(doubts)}. We couldn’t confirm that part, so it isn’t counted.`,
    ...now.says,
    item.quote && !item.cited.length && 'Wikipedia gives no outside source for this sentence.',
    twins.same.length && `The ${dates([now, ...twins.same])} records describe one investment, so we count it once.`,
    twins.unsure.length && `This may be the same investment as the ${dates(twins.unsure)} ${twins.unsure.length > 1 ? 'records' : 'record'}: they share a source or a sum. We haven’t confirmed it, so don’t add them up.`,
  ].filter(Boolean))
</script>

<section class="tie-proof" aria-labelledby="claim">
  <div class="lid"><TieGlyph kind={lineOf(link)} arrow={oneWay(link)} lit /><h3 id="claim" tabindex="-1">{claimOf(atlas, link)}</h3><button onclick={onclose}>Close{' '}<span class="sr">the evidence</span></button></div>
  {#if !now}<EvidenceWait {evidenceState} home="#claim" {onretry} />{:else}
    {#if record && !found}<p class="notice" role="status">The record in this link is no longer in our data. This is the latest one we have for the same relationship.</p>{/if}
    <!-- Above what it changes, so that on a phone the change is seen. -->
    {#if list.length > 1}<div class="others" role="group" aria-label="Records of this relationship, by date"><span>{list.length} records</span>{#each list as r (r.key)}<button aria-pressed={r === now} title={[r.what, r.contribution && partOf(r)].filter(Boolean).join(', ') || undefined} onclick={() => onrecord(r.key)}>{r.brief ?? 'No date'}</button>{/each}</div>{/if}
    <div class="read">
      <dl>
        <div><dt>Date</dt><dd>{now.date ?? 'Not recorded'}{#if now.date && !now.dated}<small>date of the report</small>{/if}{#if now.what}<small>{now.what}</small>{/if}</dd></div>
        {#if cash}
          <div><dt>{shortName(atlas.byId.get(link.from))}’s contribution</dt><dd>{now.contribution?.amount ?? now.gap.label}{#if now.contribution && termsAndSince(now.contribution)}<small>{termsAndSince(now.contribution)}</small>{:else if now.gap}<small>{now.gap.why}</small>{/if}</dd></div>
          {#if now.total}<div><dt>Round size</dt><dd>{now.total.value}{#if now.total.terms}<small>{now.total.terms}</small>{/if}</dd></div>{/if}
          {#if now.valuation}<div><dt>Company valuation</dt><dd>{now.valuation.value}{#if now.valuation.terms}<small>{now.valuation.terms}</small>{/if}</dd></div>{/if}
        {/if}
      </dl>
      <div class={['words', notes.length && 'noted']}>
        {#if item.quote}<blockquote>“{item.quote}”</blockquote>{:else}<p class="ours"><b>Our note.</b> {item.note}.</p>{/if}
        {#if notes.length}<div class="notes" role="note">{#each notes as line (line)}<p>{line}</p>{/each}</div>{/if}
        <ul class="sources">{#each sourcesOf(item) as s (s.url)}<li><a href={s.url} target="_blank" rel="noreferrer">{s.name}</a>{#if s.date}<span>{s.date}{s.gives ? `, for ${s.gives}` : ''}</span>{/if}{#if s.archive}<a class="copy" href={s.archive} target="_blank" rel="noreferrer">Archived copy{' '}<span class="sr">of {s.name}</span></a>{/if}</li>{/each}</ul>
      </div>
    </div>
  {/if}
  <p class="onward">{#each links.filter((l) => l !== link) as l (l.type + l.from)}<button onclick={() => onlook(l)}>Also: {claimOf(atlas, l)}</button>{/each}<a href="#/company/{other}">Open {shortName(atlas.byId.get(other))}’s profile</a><a href={onExplore(id, other, link, now?.key ?? record)}>See this on Explore</a></p>
</section>

<style>
  .tie-proof { --wait: 220px; scroll-margin: calc(var(--bar) + 56px) 0 64px; margin: 0 -20px; padding: 12px 20px 8px; border-block: 1px solid var(--ink); background: var(--sheet); font-size: 15px; line-height: 22px; }
  .lid { display: flex; align-items: center; gap: 12px; }
  h3 { flex: 1; min-width: 0; font: 460 23px/1.2 Newsreader, 'Newsreader Backup', Georgia, serif; letter-spacing: -0.01em; outline: none; overflow-wrap: anywhere; }
  button { flex: none; min-height: 44px; padding: 0; border: 0; background: none; font-weight: 600; text-align: left; }
  button:hover { text-decoration: underline; text-underline-offset: 4px; }
  .notice { margin: 6px 0; padding: 10px 14px; border-left: 3px solid var(--red); background: var(--paper); }
  .read { display: grid; grid-template-columns: 210px minmax(0, 1fr); gap: 4px 40px; margin-top: 4px; }
  dl div { padding: 8px 0; border-top: 1px solid var(--rule); }
  dt, small, .sources span, .others span { font-size: 14px; line-height: 20px; color: var(--muted); }
  dd { font-weight: 600; } small { display: block; font-weight: 400; }
  .words { display: grid; align-content: start; gap: 10px 32px; padding-top: 8px; border-top: 1px solid var(--rule); }
  .noted { grid-template-columns: minmax(0, 1fr) minmax(0, 250px); }
  blockquote { font: 420 21px/1.42 Newsreader, 'Newsreader Backup', Georgia, serif; text-wrap: pretty; }
  .ours { font-size: 17px; line-height: 25px; }
  .notes { align-self: start; padding-left: 14px; border-left: 2px solid var(--ink); } .notes p + p { margin-top: 8px; }
  .noted .notes { grid-area: 1 / 2 / 3; } .noted { grid-template-rows: auto 1fr; }
  .sources li { display: flex; flex-wrap: wrap; gap: 0 14px; line-height: 30px; } .sources span { line-height: 30px; } .sources a { font-weight: 600; } .sources .copy { font-weight: 400; }
  .others { display: flex; flex-wrap: wrap; align-items: center; gap: 0 20px; border-top: 1px solid var(--rule); }
  .others button { min-width: 44px; } .others [aria-pressed='true'] { color: var(--red); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; }
  .onward { display: flex; flex-wrap: wrap; gap: 0 28px; border-top: 1px solid var(--rule); margin-top: 6px; line-height: 44px; }
  .onward button { flex: initial; color: var(--red); line-height: 22px; } .onward a { display: inline-block; font-weight: 600; text-decoration: none; } .onward a:hover { color: var(--red); text-decoration: underline; }
  @media (max-width: 1180px) { .noted { grid-template: none / minmax(0, 1fr); } .noted .notes { grid-area: auto; } }
  @media (max-width: 899px) {
    h3 { font-size: 20px; } blockquote { font-size: 19px; }
    .read { grid-template-columns: minmax(0, 1fr); gap: 0; }
    dl div { display: flex; justify-content: space-between; gap: 16px; } dt { font-size: 15px; } dd { max-width: 62%; text-align: right; }
    .sources li { display: block; } .sources a { display: flex; align-items: center; min-height: 44px; } .sources span { display: block; margin-top: -10px; line-height: 20px; }
  }
</style>
