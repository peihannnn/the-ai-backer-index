<script lang="ts">
  // What we know about one investor, next to its star: the two investments, where else it put money, and the way to the sources.
  import EvidenceWait from './EvidenceWait.svelte'
  import { briefer, proofOf, termsOf } from './lib/proof.ts'
  import { compareAddress, type Backer, type Summary } from './lib/summary.ts'
  import type { Atlas, EvidenceRecord, EvidenceState } from './lib/types.ts'
  interface Props { atlas: Atlas; evidence: EvidenceRecord[] | null; evidenceState: EvidenceState; onretry: () => Promise<void>; summary: Summary; backer: Backer; /** Names of the other companies it backed. */ also: string[]; onclose: () => void }
  let { atlas, evidence, evidenceState, onretry, summary: c, backer, also, onclose }: Props = $props()
  const sides = $derived([c.left, c.right].map((id, i) => {
    const positions = atlas.links.filter((l) => l.type === 'investment' && l.from === backer.id && l.to === id).flatMap((l) => l.evidence)
    return { id, name: c.names[i]!, proof: evidence && positions.length ? proofOf(atlas, evidence, backer.id, id, positions) : null, records: backer.records[i]! }
  }))
  const total = $derived(backer.records[0] + backer.records[1])
</script>

<section class="star-card" aria-label="{backer.name}, summary">
  <div class="top-line"><h2>{backer.name}</h2><button class="shut" aria-label="Close {backer.name}" onclick={onclose}>×</button></div>
  <p class="kind">{backer.records[0] && backer.records[1] ? 'Invested in both' : `On record for ${c.names[backer.records[0] ? 0 : 1]} only`}</p>
  {#if evidenceState !== 'ready'}<EvidenceWait {evidenceState} home=".star-card .read" {onretry} />
  {:else}<dl>{#each sides as s (s.id)}{#if s.proof}<div><dt>{s.name}</dt><dd>{#if s.proof.contribution}<b>{s.proof.contribution.value}</b>{#if termsOf(s.proof.contribution)}<small>{termsOf(s.proof.contribution)}</small>{/if}{:else if s.proof.gap}<em>{s.proof.gap.label}</em>{/if}<small class="date">{s.proof.date ? briefer(s.proof.date) : 'No date on record'}</small></dd></div>{/if}{/each}</dl>{/if}
  {#if also.length}<p class="also">Also backed {also.slice(0, 3).join(', ')}{also.length > 3 ? ` and ${also.length - 3} more` : ''}.</p>{/if}
  <a class="read" href={compareAddress(c, backer.id)}>Read the evidence <span>{total} {total === 1 ? 'record' : 'records'}</span><i aria-hidden="true">→</i></a>
</section>

<style>
  .star-card { padding: 18px 20px 20px; border: 1px solid #56502f; border-color: color-mix(in srgb, var(--gold) 38%, transparent); border-radius: 16px; background: rgb(14 21 41 / 0.985); box-shadow: 0 24px 70px rgb(0 0 0 / 0.55), 0 0 60px rgb(240 198 124 / 0.08); }
  .top-line { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
  h2 { font: 460 27px/30px Newsreader, 'Newsreader Backup', Georgia, serif; letter-spacing: -0.015em; }
  .shut { flex: none; width: 36px; height: 36px; margin: -6px -8px 0 0; padding: 0; border: 0; border-radius: 50%; background: none; font-size: 24px; line-height: 1; color: var(--muted); } .shut:hover { background: var(--soft); color: var(--ink); }
  .kind { margin-top: 2px; font-size: 14px; color: var(--gold); }
  dl { margin-top: 12px; } dl div { display: grid; grid-template-columns: 96px 1fr; gap: 12px; padding: 10px 0; border-top: 1px solid var(--rule); } dt { font-size: 14px; line-height: 24px; color: var(--muted); overflow-wrap: anywhere; }
  dd b { margin-right: 7px; font: 460 25px/26px Newsreader, 'Newsreader Backup', Georgia, serif; font-variant-numeric: lining-nums; } dd em { font: italic 17px/24px Newsreader, 'Newsreader Backup', Georgia, serif; color: var(--muted); } small { font-size: 13px; line-height: 18px; color: var(--muted); } .date { display: block; color: var(--ink); }
  .also { padding-top: 10px; border-top: 1px solid var(--rule); font-size: 13px; line-height: 19px; color: var(--muted); }
  .read { display: flex; align-items: center; gap: 8px; min-height: 48px; margin-top: 14px; padding: 0 18px; border-radius: 24px; background: var(--gold); color: #0b1020; font-size: 15px; font-weight: 700; text-decoration: none; transition: background 0.15s; } .read:hover { background: #ffdf9f; color: #0b1020; } .read:focus-visible { outline-color: #fff; }
  .read span { font-weight: 400; } i { margin-left: auto; font-style: normal; transition: transform 0.15s; } .read:hover i { transform: translateX(3px); }
</style>
