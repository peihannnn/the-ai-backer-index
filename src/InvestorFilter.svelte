<script lang="ts">
  // The line above the drawing. It holds no state: the page owns the words and the category.
  interface Props { words: string; category: string; categories: { id: string; name: string; n: number }[]; total: number; found: number | null; compact: boolean; onfirst: () => void; onreset: () => void }
  let { words = $bindable(), category = $bindable(), categories, total, found, compact, onfirst, onreset }: Props = $props()
  let field = $state<HTMLInputElement>()
  function reset() { onreset(); field?.focus({ preventScroll: true }) }
  function key(e: KeyboardEvent) {
    if (e.isComposing) return
    if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); if (found) onfirst() }
    // Escape empties the field first. Only an empty field lets it through to clear the chosen investor.
    if (e.key === 'Escape' && words) { e.preventDefault(); e.stopPropagation(); words = '' }
  }
</script>

<search aria-label="Investors in this comparison">
  <input bind:this={field} bind:value={words} type="text" enterkeyhint="search" autocomplete="off" spellcheck="false" aria-label="Find an investor in this comparison" placeholder="Find among these {total} investors" onkeydown={key} />
  <label><span class={[compact && 'sr']}>Category</span> <select bind:value={category}><option value="">{compact ? 'All categories' : 'All'}</option>{#each categories as c (c.id)}<option value={c.id}>{c.name} ({c.n})</option>{/each}</select></label>
  <p role="status">{#if compact && found === 0}<b>0</b> of {total} match{:else if found === 0}No investor here matches{words.trim() ? ` “${words.trim()}”` : ''}{category && words.trim() ? ' in this category' : ''}.{:else if found}<b>{found}</b> of {total} {found === 1 ? 'matches' : 'match'}{/if}</p>
  {#if found !== null}<div>{#if found}<button onclick={onfirst}>Go to first</button>{/if}<button onclick={reset}>Reset</button></div>{/if}
</search>

<style>
  search { display: flex; align-items: center; gap: 6px 30px; min-height: 46px; margin-bottom: 26px; border-top: 1px solid var(--edge); font-size: 15px; }
  input { width: 250px; height: 45px; padding: 0; border: 0; border-bottom: 1px solid transparent; background: none; }
  input::placeholder { color: var(--muted); opacity: 1; }
  input:hover { border-color: var(--rule); } input:focus { border-color: transparent; }
  label { color: var(--muted); white-space: nowrap; }
  select { height: 44px; border: 0; background: none; color: var(--ink); font-weight: 600; field-sizing: content; }
  p { color: var(--muted); } b { color: var(--ink); font-variant-numeric: tabular-nums; }
  div { display: flex; gap: 22px; margin-left: auto; }
  button { min-height: 44px; padding: 0; border: 0; background: none; font-weight: 600; color: var(--red); white-space: nowrap; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; } button:hover { text-decoration-thickness: 2px; }
  /* Two rows that are always there, so the results have a place to appear without pushing the drawing down. */
  :global(.compact) search { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0; margin-bottom: 14px; }
  :global(.compact) input { width: 100%; font-size: 16px; text-overflow: ellipsis; } :global(.compact) input:not(:focus) { border-bottom-color: var(--rule); }
  :global(.compact) p { grid-area: 1 / 2; } :global(.compact) p:not(:empty) { margin-left: 14px; }
  :global(.compact) label { grid-area: 2 / 1; } :global(.compact) select { margin-left: -4px; max-width: 100%; min-width: 44px; font-size: 16px; text-overflow: ellipsis; }
  :global(.compact) div { grid-area: 2 / 2; gap: 14px; margin-left: 14px; }
</style>
