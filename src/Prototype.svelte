<script lang="ts">
  // Only while trying things out, and never in the built site.
  import { look, PLACES, SKIES, tryOut, type Place, type SkyColour } from './lib/look.svelte.ts'
</script>

<aside class="try" aria-label="Prototype">
  <span>Words</span>{#each Object.entries(PLACES) as [id, name] (id)}<button aria-pressed={look.place === id} onclick={() => tryOut({ place: id as Place })}>{name}</button>{/each}
  <span>Sky</span>{#each Object.entries(SKIES) as [id, name] (id)}<button aria-pressed={look.sky === id} onclick={() => tryOut({ sky: id as SkyColour })}>{name}</button>{/each}
</aside>

<style>
  .try { position: fixed; z-index: 8; left: auto; right: 384px; top: 14px; bottom: auto; height: auto; display: flex; align-items: center; gap: 2px; margin: 0; padding: 4px 6px; overflow: visible; border: 1px dashed #ffffff55; border-radius: 22px; background: #000a; font-size: 12px; white-space: nowrap; }
  .try > * { margin: 0; } span { padding: 0 6px 0 8px; color: #ffffff90; } button { height: 28px; padding: 0 9px; border: 0; border-radius: 14px; background: none; color: #ffffffc0; } button:hover { color: #fff; } [aria-pressed='true'] { background: #fff; color: #111 !important; font-weight: 600; }
  @media (max-width: 1439px) { .try { top: auto; right: auto; left: 24px; bottom: 64px; } } @media (max-width: 899px) { .try { display: none; } }
</style>
