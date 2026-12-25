<script lang="ts">
  // What the lines mean. Only the kinds that this company has.
  import Glyph from './TieGlyph.svelte'
  import { lineOf, oneWay, type Kind } from './lib/ties.ts'
  import type { Link } from './lib/types.ts'
  let { links }: { links: Link[] } = $props()
  const any = (kind: Kind, way: boolean) => links.some((l) => lineOf(l) === kind && oneWay(l) === way)
  const KEY: [Kind, boolean, string][] = [['investment', true, 'Investment, from investor to company'], ['business', true, 'Business, from supplier or owner'], ['business', false, 'Partners, both ways'], ['other', true, 'Shared people, from the company they left'], ['other', false, 'Rivals and disputes'], ['unconfirmed', true, 'Unconfirmed, not counted as an investment']]
</script>
<ul aria-label="What the lines mean">{#each KEY.filter(([kind, way]) => any(kind, way)) as [kind, way, text] (text)}<li><Glyph {kind} arrow={way} />{text}</li>{/each}</ul>
<style>
  ul { display: flex; flex-wrap: wrap; gap: 4px 26px; margin-top: auto; padding: 12px 0 16px; border-top: 1px solid var(--rule); font-size: 14px; color: var(--muted); } li { display: flex; align-items: center; gap: 10px; }
</style>
