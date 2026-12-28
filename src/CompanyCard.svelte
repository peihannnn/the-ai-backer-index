<script lang="ts">
  // A company met while wandering: who backed it, what it shares with the two, and where to go from here.
  interface Props { id: string; name: string; /** Best known first. */ backers: string[]; pair: [string, string]; /** Investors it shares with each of the two. */ common: [number, number]; oncompare: (side: number) => void; onclose: () => void }
  let { id, name, backers, pair, common, oncompare, onclose }: Props = $props()
</script>

<section class="company-card" aria-label="{name}, summary">
  <div class="top-line"><h2>{name}</h2><button class="shut" aria-label="Close {name}" onclick={onclose}>×</button></div>
  <p class="kind">{backers.length} {backers.length === 1 ? 'investor' : 'investors'} on record</p>
  <p class="who-backed">{backers.slice(0, 5).join(', ')}{backers.length > 5 ? ` and ${backers.length - 5} more` : ''}</p>
  <div class="choices">{#each pair as other, k}<button class="choice" onclick={() => oncompare(k)}>Compare with {other}<b>{common[k]} shared</b></button>{/each}</div>
  <a href="#/company/{id}">Company profile →</a>
</section>

<style>
  .company-card { padding: 18px 20px 14px; border: 1px solid var(--edge); border-radius: 16px; background: color-mix(in srgb, var(--sheet) 97%, transparent); box-shadow: 0 24px 70px rgb(0 0 0 / 0.55); }
  .top-line { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
  h2 { font: 460 27px/30px Newsreader, 'Newsreader Backup', Georgia, serif; letter-spacing: -0.015em; }
  .shut { flex: none; width: 36px; height: 36px; margin: -6px -8px 0 0; padding: 0; border: 0; border-radius: 50%; background: none; font-size: 24px; line-height: 1; color: var(--muted); } .shut:hover { background: var(--soft); color: var(--ink); }
  .kind { margin-top: 2px; font-size: 14px; color: var(--cool); } .who-backed { margin-top: 10px; font: 430 17px/24px Newsreader, 'Newsreader Backup', Georgia, serif; }
  .choices { display: grid; gap: 8px; margin-top: 14px; } .choice { display: flex; justify-content: space-between; align-items: center; min-height: 44px; padding: 0 16px; border: 1px solid var(--gold); border-radius: 22px; background: none; font-size: 14px; font-weight: 600; transition: background 0.15s, color 0.15s; } .choice b { font-weight: 400; color: var(--gold); } .choice:hover { background: var(--gold); color: #0b1020; } .choice:hover b { color: inherit; }
  a { display: inline-block; margin-top: 6px; padding: 8px 0; font-size: 14px; color: var(--muted); text-decoration: none; } a:hover { color: var(--gold); }
</style>
