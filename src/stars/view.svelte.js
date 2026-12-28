// How big the window is. A star page is one 1600 x 900 picture where that can still be read, and an ordinary page that scrolls where it can't.
export const view = $state({ w: innerWidth, h: innerHeight })
addEventListener('resize', () => { view.w = document.documentElement.clientWidth || innerWidth; view.h = innerHeight })
export const flows = () => view.w < 1200 || view.h < 620

// A page or a list can appear under a mouse that is resting. The browser calls that entering, but nobody pointed at anything.
let last = null
for (const kind of ['pointermove', 'pointerdown', 'pointerup']) addEventListener(kind, (e) => (last = [e.screenX, e.screenY]), { capture: true, passive: true })
/** Runs `act` when the pointer itself moved onto something, not when something moved under the pointer. */
export const pointed = (act) => (e) => { if (!last || last[0] !== e.screenX || last[1] !== e.screenY) act(e) }
