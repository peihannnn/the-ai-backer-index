<script>
  // A logo, or a small star where we hold none.
  import { MARKS } from './marks.js'
  import { spark } from './draw.svelte.js'
  let { id, size = 24, color = 'currentColor' } = $props()
  const m = $derived(MARKS[id])
</script>
<svg width={size} height={size} viewBox={m?.[0] ?? '0 0 24 24'} aria-hidden="true"><path d={m?.[1] ?? spark(12, 12, 10)} fill={color} fill-rule="evenodd" /></svg>
<style>svg { flex: none; display: block; }</style>
