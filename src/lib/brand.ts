/** The site's name. index.html, which is read before any code runs, repeats it; test/brand.test.ts keeps the two the same. */
export const SITE = 'Starbacked'
/** A page's title in the browser tab, with the page first so tabs can be told apart. */
export const titled = (page: string) => `${page} | ${SITE}`
/** Every page the header and the menu lead to, in their order. */
export const PAGES = [['', 'Star chart'], ['sea', 'Explore'], ['compare', 'Compare'], ['connect', 'Connect'], ['time', 'Time machine'], ['play', 'Play'], ['about', 'About']] as const
