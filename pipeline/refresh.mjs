// What has changed since the data was last collected? Lists it for review, and changes nothing on the site.
// It collects into a copy of its own, pipeline/cache/refresh/, so the collection the site was built from stays as it is.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { changes, report } from './changes.mjs'
const here = fileURLToPath(new URL('.', import.meta.url)), root = `${here}cache/refresh/`, copy = `${root}pipeline/`
const json = (p) => JSON.parse(fs.readFileSync(p, 'utf8'))
fs.mkdirSync(copy, { recursive: true })
for (const f of fs.readdirSync(here)) if (f !== 'cache') fs.cpSync(here + f, copy + f, { recursive: true })
for (const step of ['1-collect.mjs', '2-extract.mjs']) execFileSync(process.execPath, [copy + step], { stdio: 'inherit' })
const { rejected, rewritten, kept } = json(`${here}corrections.json`)
const found = changes(json(`${copy}cache/evidence.json`).evidence, json(`${here}../public/data/evidence.json`), { ...rejected, ...rewritten })
found.gone = found.gone.filter((e) => !kept[e.quote])
fs.writeFileSync(`${root}report.md`, report(found, new Date().toISOString().slice(0, 10)))
console.log(`${found.added.length} new, ${found.reworded.length} reworded, ${found.gone.length} gone. To review: ${root}report.md`)
