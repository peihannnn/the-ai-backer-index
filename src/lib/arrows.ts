// Arrow keys move to the nearest name in that direction, so the map is one stop for Tab and not sixty.
// A name counts only when all of it lies that way: names in one column differ in width, and right must not mean down.
const WAYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
export function arrows(stage: HTMLElement): () => void {
  const all = () => [...stage.querySelectorAll<HTMLElement>('[data-node]')]
  const only = (el: HTMLElement) => { for (const n of all()) n.tabIndex = n === el ? 0 : -1 }
  // When names come or go, one of them can still be reached.
  const settle = () => { const list = all(); if (list.length && list.filter((n) => n.tabIndex === 0).length !== 1) only(list.find((n) => n.getAttribute('aria-pressed') === 'true') ?? list[0]!) }
  const watch = new MutationObserver(settle); watch.observe(stage, { childList: true, subtree: true }); settle()
  const focus = (e: FocusEvent) => { const n = (e.target as HTMLElement); if (n.matches('[data-node]')) only(n) }
  function key(e: KeyboardEvent) {
    const way = WAYS[e.key], from = e.target as HTMLElement
    if (!way || !from.matches('[data-node]') || e.altKey || e.metaKey || e.ctrlKey) return
    e.preventDefault()
    const a = from.getBoundingClientRect(); let best: HTMLElement | null = null, least = Infinity
    for (const n of all()) {
      const b = n.getBoundingClientRect(), [x, y] = [b.x + b.width / 2 - a.x - a.width / 2, b.y + b.height / 2 - a.y - a.height / 2]
      const gap = way[0] > 0 ? b.left - a.right : way[0] < 0 ? a.left - b.right : way[1] > 0 ? b.top - a.bottom : a.top - b.bottom
      const far = x * way[0] + y * way[1] + 2.2 * (Math.abs(x * way[1]) + Math.abs(y * way[0]))
      if (n !== from && gap > -4 && far < least) { least = far; best = n }
    }
    best?.focus({ preventScroll: true }); best?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  stage.addEventListener('focusin', focus); stage.addEventListener('keydown', key)
  return () => { watch.disconnect(); stage.removeEventListener('focusin', focus); stage.removeEventListener('keydown', key) }
}
