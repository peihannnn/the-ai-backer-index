// Whether the mouse was really moved. When a page scrolls, the browser says the mouse "entered" whatever slid beneath it, although
// nobody touched it. And after a key, the keyboard leads until the mouse travels further than a nudge.
const NUDGE = 6
interface Place { x: number; y: number }
let at: Place | null = null, resting: Place | null = null, keys = false, byKey = false, last: PointerEvent | null = null
const QUIET = ['Shift', 'Control', 'Alt', 'Meta']

// These listen before anything on the page does.
addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return
  const was = at
  at = { x: e.clientX, y: e.clientY }
  // The first report only says where the mouse is.
  if (!was) { resting = at; return }
  if (was.x === at.x && was.y === at.y) return
  if (keys && resting && Math.hypot(at.x - resting.x, at.y - resting.y) < NUDGE) return
  keys = false; last = e
}, true)
addEventListener('keydown', (e) => { if (QUIET.includes(e.key)) return; keys = byKey = true; resting = at }, true)
addEventListener('pointerdown', () => { keys = byKey = false }, true)
addEventListener('focusin', () => { byKey = keys }, true)

/** True for a pointermove that someone made on purpose, with a mouse. */
export const intended = (e: PointerEvent): boolean => e === last
/** True while the keyboard has its focus inside this element. Nothing there may disappear because of the mouse. */
export const keyboardIn = (el: Element | null | undefined): boolean => byKey && !!el?.contains(document.activeElement)
