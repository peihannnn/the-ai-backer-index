/** The site's name. index.html, which is read before any code runs, repeats it; test/brand.test.ts keeps the two the same. */
export const SITE = 'The AI Backer Index'
/** A page's title in the browser tab, with the page first so tabs can be told apart. */
export const titled = (page: string) => `${page} | ${SITE}`
/** Where Compare, Explore and About live, in the order the header and the menu show them. */
export const PAGES = [['compare', 'Compare'], ['sea', 'Explore'], ['about', 'About']] as const
