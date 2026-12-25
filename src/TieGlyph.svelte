<script lang="ts">
  // A tie, small, for the key and beside a sentence.
  import Tie from './Tie.svelte'
  import type { Kind } from './lib/ties.ts'
  interface Props { kind: Kind; arrow?: boolean; wide?: number; lit?: boolean }
  let { kind, arrow = true, wide = 40, lit = false }: Props = $props()
</script>
<svg width={wide} height="12" viewBox="0 0 {wide} 12" aria-hidden="true"><Tie {kind} level={lit ? 'lit' : ''} d="M1 6H{arrow ? wide - 8 : wide - 1}" tip={arrow ? [wide - 1, 6] : null} /></svg>
<style>svg { flex: none; overflow: visible; }</style>
