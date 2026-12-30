# Starbacked

**Who is behind the AI companies?** Every investor draws its own constellation. Follow the money between them, and read the source behind every investment.

[![Explore: OpenAI in the middle, its ties around it, and the evidence for one of them](docs/demo.gif)](https://peihannnn.github.io/the-ai-backer-index/demo.mp4)

**[Watch the demo](https://peihannnn.github.io/the-ai-backer-index/demo.mp4)** (44 seconds, with music) or **[open the site](https://peihannnn.github.io/the-ai-backer-index/)**.

![Compare: the investors of OpenAI and Anthropic, and the 19 they share](docs/compare.png)

As of December 22, 2026 it holds 547 companies and investors, 746 connected pairs and 1,015 records. Every record has a source.

## What you can do

- **Star chart:** the companies each investor backs, drawn as a constellation.
- **Compare** two companies: who backed both, who backed only one, and the evidence for each side.
- **Connect** any two names: the shortest documented chain between them, with the evidence for each step.
- **Time machine:** watch the investments arrive, one ring a year from 2012.
- **Play:** guess whose constellation it is, who came first and which company is missing. Every answer shows its source.
- **Explore** one company with every tie around it: who funds it, whom it funds, its business and other ties. Point at a star to see who else it is tied to, read the evidence, then travel there.
- **Company pages:** funding history round by round, with everyone on record.
- **Share what you see.** The choice, the filter and the record are in the address. If a shared link names a record that is no longer in the data, the page says so and never swaps in another without a word.

## Rules it follows

- **A gap is not a zero.** "No recorded investment" means we found no source, not that there was none. "Undisclosed" appears only when a source says so.
- **Different sums stay apart.** A round's size, one investor's part and a company's valuation are never mixed. Committed money is not called paid.
- **One round is counted once.** Reports are joined by a reviewed round id, never because their dates or amounts match.
- **It works without a mouse,** on small phones and at 200% zoom, and doesn't rely on color alone.

## Run it

Needs Node 24.

```
npm install
npm run dev
```

## Checks

| Command | What it checks |
|---|---|
| `npm test` | The data and the logic. No browser needed. |
| `npm run check` | Types and Svelte's warnings. New `.ts` files are strict; older `.js` files are not checked. |
| `npm run e2e` | The built site in Chrome, at desktop and phone size. Chrome must be installed. |
| `npm run e2e:firefox`, `npm run e2e:webkit` | The same in Firefox, and in WebKit, Safari's engine. First run `npx playwright install firefox webkit`. |

`npm run demo` films the site again for the top of this page. It needs Chrome and a Mac with Apple's command line tools.

GitHub runs all of them on every push to `trunk`. Publishing is a separate workflow, started by hand, and it runs the checks first.

## How it is built

Svelte 5 and Vite, with no server: the site is static files and two JSON files of data.

| Where | What |
|---|---|
| `src/*.svelte` | The pages and their parts |
| `src/stars/` | The star pages: the chart, Compare, Connect, Time machine and Play. `data.js` is their reading of the data |
| `src/lib/` | The logic, kept apart from the pages so it can be tested without a browser. `explore.js` reads one record, `profile.ts` builds a funding history |
| `pipeline/` | Makes the data |
| `pipeline/manual/`, `pipeline/corrections.json` | Every record and correction made by hand, with its reason or source |
| `test/`, `e2e/` | Tests of the logic, and of the site in a browser |

## Where the data comes from

1. `npm run collect` downloads Wikipedia articles, Wikidata records and Epoch AI's company tables into `pipeline/cache/`.
2. `npm run extract` finds sentences that name two companies, sorts them by wording rules, applies the corrections and writes `public/data/`.

`npm run refresh` shows what has changed since. It collects into a folder of its own and lists the new, reworded and vanished sentences in `pipeline/cache/refresh/report.md`, without touching the site's data. GitHub runs it on the 1st of each month once `.github/workflows/refresh.yml` is on the default branch. To take changes in, read the list, copy what you have read into `pipeline/later.json`, note in `pipeline/corrections.json` what to reject, fix or keep, then run `node pipeline/3-build.mjs`.

The rules found 699 matches in 27,529 sentences. An AI model then read every one: 54 were rejected and 24 corrected. Another 161 are investors those quotes name but the program had missed, and 210 come from funding, ownership and other sources found by hand or listed by Wikidata.

### Limits

- The matches were checked by an AI model, so follow the source before relying on a record.
- Coverage follows Wikipedia, so well-known and US companies have more records.
- The downloads are not in this repository. Collecting again fetches newer articles, so it won't give exactly the same data, and new matches need a new review.
- 8 of the 552 investments have no date, because no source we could check gives one. The Time machine leaves them out and says so.
- Not yet tried with a screen reader or on a real phone. The tests cover names, focus, keyboard use and phone sizes, which is not the same.

## License and credits

The code is under the [MIT license](LICENSE). The data is not: each source below keeps its own license.

Quotations: Wikipedia contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Valuation and revenue: [Epoch AI](https://epoch.ai/data/ai-companies), CC BY. Company facts: Wikidata, CC0.

The idea of jumping from one company to the next comes from [BookJumpr](https://bookjumpr.com/), which does this for books. This project isn't connected to it.
