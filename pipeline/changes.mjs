// What a new collection has that the site doesn't, and the other way round. Kept apart from refresh.mjs so it can be tested.
const pair = (e) => [e.from, e.to].sort().join(' and ')
const words = (t) => new Set(t.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
function alike(p, q) { const a = words(p), b = words(q); let both = 0; for (const w of a) if (b.has(w)) both++; return both / Math.max(a.size, b.size, 1) }
/**
 * `found` is what step 2 has just read, `held` is public/data/evidence.json, `handled` the matches a reviewer already turned down or replaced.
 * A sentence is known by its words and its two companies. A reviewer may have changed its direction or its kind, so those are not compared.
 */
export function changes(found, held, handled) {
  const quoted = held.filter((e) => e.quote), known = new Set(quoted.map((e) => `${pair(e)}|${e.quote}`)), now = new Set(found.map((e) => e.quote))
  const gone = [...new Map(quoted.filter((e) => !now.has(e.quote)).map((e) => [e.quote, e])).values()]
  const seen = new Set(), added = [], reworded = []
  for (const e of found) {
    const id = `${pair(e)}|${e.quote}`
    if (handled[e.key] || known.has(id) || seen.has(id)) continue
    seen.add(id)
    const was = gone.filter((g) => pair(g) === pair(e)).map((g) => [alike(g.quote, e.quote), g]).sort((p, q) => q[0] - p[0])[0]
    if (was?.[0] >= 0.6) reworded.push({ ...e, was: was[1].quote }); else added.push(e)
  }
  const moved = new Set(reworded.map((e) => e.was))
  return { added, reworded, gone: gone.filter((e) => !moved.has(e.quote)) }
}
/** The list a reviewer works through. */
export function report({ added, reworded, gone }, day) {
  const line = (e) => `- [ ] **${e.from} → ${e.to}** (${e.type}${e.year ? `, ${e.year}` : ''}${e.key ? `, \`${e.key}\`` : ''}), ${e.article ?? e.page}: “${e.quote}”`
  const part = (title, says, list, more = () => '') => `## ${title}: ${list.length}\n\n${says}\n\n${list.map((e) => line(e) + more(e)).join('\n') || 'None.'}\n`
  return `# Records to review, ${day}\n\n${part('New', 'Sentences the site does not have. Read each one: is the kind right, and the direction?', added)}\n${part('Reworded', 'The article now says it differently. Is an amount, a date or a name different?', reworded, (e) => `\n  - was: “${e.was}”`)}\n${part('Gone', 'The site quotes these, but the article no longer says them. The site links to the version it quoted, so nothing is broken. Was it corrected?', gone)}`
}
