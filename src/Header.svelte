<script lang="ts">
  // The same header on every page: the name, three places to go, and the search. Narrow windows get a search button and a menu.
  import { tick } from 'svelte'
  import Logo from './Logo.svelte'
  import Picker from './Picker.svelte'
  import { PAGES, SITE } from './lib/brand.ts'
  import type { Atlas } from './lib/types.ts'
  interface Props { atlas: Atlas | null; page: string; onpick: (id: string) => void }
  let { atlas, page, onpick }: Props = $props()

  const FIND = 'Find a company or investor'
  const mac = /Mac|iP/.test(navigator.platform)
  let wide = $state(innerWidth), sheet = $state<HTMLDialogElement>(), menu = $state<HTMLElement>(), box = $state<HTMLElement>(), searching = $state(false), open = $state(false)
  const narrow = $derived(wide < 900)
  // Where the reader was before the search box took over.
  let from: HTMLElement | null = null

  export async function find() {
    const other = document.querySelector('dialog[open]')
    if (!atlas || (other && other !== sheet)) return
    menu?.hidePopover()
    if (narrow) { searching = true; sheet?.showModal() }
    await tick()
    ;(narrow ? sheet : box)?.querySelector('input')?.focus()
  }
  function shortcut(e: KeyboardEvent) { if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k' && atlas) { e.preventDefault(); find() } }
  function entered(e: FocusEvent) { if (!box?.contains(e.relatedTarget as Node | null)) from = e.relatedTarget as HTMLElement | null }
  // The first Escape closes the list of names, which is the Picker's own. With no list open, Escape goes back to where the reader was.
  function leave(e: KeyboardEvent) {
    if (e.key !== 'Escape') return
    e.stopPropagation()
    if (from?.isConnected) from.focus()
    else (e.target as HTMLElement).blur()
  }
  function pick(id: string) { sheet?.close(); if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); onpick(id) }
  // A window that grows while the search sheet is open would leave the sheet over a header that has its own search box.
  $effect(() => { if (!narrow) sheet?.close() })
</script>

<svelte:window onkeydown={shortcut} onhashchange={() => menu?.hidePopover()} bind:innerWidth={wide} />

{#snippet lens()}<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path d="m13 13 5 5" /></svg>{/snippet}
{#snippet links()}{#each PAGES as [to, label] (to)}<a href="#/{to}" aria-current={page === (to || 'home') ? 'page' : undefined} onclick={() => menu?.hidePopover()}>{label}</a>{/each}{/snippet}

<header>
  <a class="brand" href="#/"><Logo /><span>{SITE}</span></a>
  {#if narrow}
    <button class="icon" aria-label={FIND} disabled={!atlas} onclick={find}>{@render lens()}</button>
    <button class="icon" aria-label="Menu" popovertarget="menu" aria-expanded={open}><svg viewBox="0 0 20 20" aria-hidden="true"><path d={open ? 'M4 4l12 12M16 4 4 16' : 'M2 5h16M2 10h16M2 15h16'} /></svg></button>
    <nav id="menu" popover="auto" aria-label="Main" bind:this={menu} ontoggle={(e) => (open = e.newState === 'open')}>{@render links()}</nav>
  {:else}
    <nav aria-label="Main">{@render links()}</nav>
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="find" bind:this={box} onfocusin={entered} onkeydown={leave}>{@render lens()}{#if atlas}<Picker {atlas} label={FIND} placeholder={FIND} onpick={pick} />{:else}<div class="picker"><input type="text" aria-label={FIND} placeholder={FIND} disabled /></div>{/if}<kbd aria-hidden="true">{mac ? '⌘ K' : 'Ctrl K'}</kbd></div>
  {/if}
</header>
<dialog bind:this={sheet} aria-label={FIND} onclose={() => (searching = false)}>
  {#if searching}<div class="seek"><div class="find">{@render lens()}<Picker {atlas} label={FIND} placeholder="Company or investor" onpick={pick} /></div><button class="cancel" onclick={() => sheet?.close()}>Cancel</button></div>{/if}
</dialog>
