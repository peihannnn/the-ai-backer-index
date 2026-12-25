<script lang="ts">
  // Stands where the evidence goes: while it loads, and when it could not be loaded. The rest of the page works without it.
  import { tick } from 'svelte'
  import type { EvidenceState } from './lib/types.ts'
  // home: where the focus goes when the evidence arrives and takes the button's place.
  interface Props { evidenceState: EvidenceState; home: string; onretry: () => Promise<void> }
  let { evidenceState, home, onretry }: Props = $props()
  let tried = $state(false)
  const waiting = $derived(evidenceState === 'loading')
  async function again() {
    if (evidenceState !== 'failed') return
    const to = home
    await onretry(); tried = true
    await tick()
    if (document.activeElement === document.body) document.querySelector<HTMLElement>(to)?.focus({ preventScroll: true })
  }
</script>

<div class={['evidence-wait', waiting && 'waiting']}>
  <p class={[!waiting && 'missing']} role="status">{waiting ? 'Opening the sources…' : evidenceState === 'retrying' ? 'Trying again…' : tried ? 'The sources still didn’t load.' : 'The sources didn’t load.'}</p>
  {#if !waiting}<p>The connections on this page are all here. Only the evidence is missing.</p><button aria-disabled={evidenceState === 'retrying'} onclick={again}>Try again</button>{/if}
</div>

<style>
  .evidence-wait { padding: 12px 0; font-size: 15px; line-height: 22px; color: var(--muted); }
  /* A page with something below the evidence sets --wait, so that nothing is seen to move when it arrives. */
  .waiting { min-height: var(--wait, 0); }
  .missing { font: italic 400 19px/26px Newsreader, 'Newsreader Backup', Georgia, serif; color: var(--ink); }
  button { min-height: 44px; padding: 0; border: 0; background: none; font-weight: 600; color: var(--red); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; }
  button:hover { text-decoration-thickness: 2px; }
  button[aria-disabled='true'] { color: var(--muted); cursor: default; }
</style>
