<script lang="ts">
  // One tie, drawn. Its shape says the kind and its arrowhead the direction, so neither needs a colour.
  // level: lit (chosen, rust), near (pointed at or focused, dark ink), ink and quiet (between two other companies).
  import { headPath, type Kind, type Point } from './lib/ties.ts'
  interface Props { kind: Kind; d: string; tip?: Point | null; angle?: number; level?: '' | 'lit' | 'near' | 'ink' | 'quiet'; faded?: boolean }
  let { kind, d, tip = null, angle = 0, level = '', faded = false }: Props = $props()
</script>
<g class={[kind, level, faded && 'faded']}>
  <path class="wire" {d} />{#if kind === 'business'}<path class="wire gap" {d} />{/if}
  {#if tip}<path class="head" d={headPath(tip, angle, level === 'lit' || level === 'near' ? 11 : 9)} />{/if}
</g>
<style>
  g { --line: var(--ink); --thick: 1.3; transition: opacity 0.15s; } .faded { opacity: 0.2; } .lit { --line: var(--red); } .quiet { --line: #7486ab; }
  .wire { fill: none; stroke: var(--line); stroke-width: var(--thick); } .head { fill: var(--line); stroke: var(--line); stroke-width: 1.3; }
  .business { --thick: 4.4; } .other { --thick: 2.2; } .unconfirmed { --thick: 1.5; }
  .other .wire { stroke-linecap: round; stroke-dasharray: 0.1 5.5; } .unconfirmed .wire { stroke-dasharray: 9 6; } .unconfirmed .head { fill: var(--back, var(--paper)); }
  .investment:is(.lit, .near), .unconfirmed:is(.lit, .near) { --thick: 2.2; } .business:is(.lit, .near) { --thick: 5.6; } .other:is(.lit, .near) { --thick: 3; } .business:is(.ink, .quiet) { --thick: 3.8; }
  .gap { stroke: var(--back, var(--paper)); stroke-width: 2; } :is(.ink, .quiet) .gap { stroke-width: 1.6; }
</style>
