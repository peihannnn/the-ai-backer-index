<script>
  // The header inside a wide star page. A narrow window has the site's own header above the page instead.
  import { PAGES, SITE } from '../lib/brand.ts'
  import { spark } from './draw.svelte.js'
  let { page, left = 240 } = $props()
</script>
<header class="k-head"><a class="k-brand" href="#/"><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><path d={spark(15, 15, 14)} fill="#ffe2a8" /></svg>{SITE}</a>
  <nav class="k-nav" aria-label="Main" style:left="{left}px">{#each PAGES as [to, label] (to)}<a href="#/{to}" aria-current={page === (to || 'home') ? 'page' : undefined}>{label}</a>{/each}</nav></header>
