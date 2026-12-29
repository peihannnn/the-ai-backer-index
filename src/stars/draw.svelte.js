// Small drawing helpers every page here shares.
import { BLUE, GOLD, ROSE } from './tones.js'
export { BLUE, GOLD, ROSE }
export const TONE = { a: ROSE, both: GOLD, b: BLUE }
export const count = (n, one, many) => `${n} ${n === 1 ? one : many}`
/** A four-pointed star. */
export const spark = (x, y, r, k = 0.13) => { const q = r * k; return `M${x} ${y - r}Q${x + q * 0.6} ${y - q * 0.6} ${x + r} ${y}Q${x + q * 0.6} ${y + q * 0.6} ${x} ${y + r}Q${x - q * 0.6} ${y + q * 0.6} ${x - r} ${y}Q${x - q * 0.6} ${y - q * 0.6} ${x} ${y - r}Z` }
export function random(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
// Widths are measured again whenever a font arrives, however late.
let known = $state.raw(new Map()), pen
export function wide(text, px, weight = 460) { const map = known, key = `${weight} ${px} ${text}`; if (!map.has(key)) { pen ??= document.createElement('canvas').getContext('2d'); pen.font = `${weight} ${px}px 'Atlas Serif', Georgia, serif`; map.set(key, pen.measureText(text).width) } return map.get(key) }
document.fonts.addEventListener('loadingdone', () => (known = new Map()))
/** Settled when the letters are here, or after two seconds without them. Only the star pages ask for them. */
let asked
export const letters = () => (asked ??= Promise.race([Promise.all(['', 'italic '].map((f) => document.fonts.load(`${f}460 16px 'Atlas Serif'`))), new Promise((r) => setTimeout(r, 2000))]).catch(() => {}))
/** One line, or two of about the same length when one is too wide. */
export function wrap(text, px, room) {
  if (wide(text, px) <= room || !text.includes(' ')) return [text]
  const w = text.split(' '); return w.slice(1).map((_, i) => [w.slice(0, i + 1).join(' '), w.slice(i + 1).join(' ')]).sort((p, q) => Math.max(...p.map((t) => wide(t, px))) - Math.max(...q.map((t) => wide(t, px))))[0]
}
const TAIL = [' Venture Partners', ' Capital Partners', ' Capital Management', ' Investment Group', ' Investment Management', ' Partners', ' Management', ' Group']
/** Drops "Investment Group" and the like, unless what is left says too little. */
export function short(n) { if (n === 'D1 Capital Partners') return 'D1 Capital'; if (n.length < 17 || n.startsWith('The ')) return n; const t = TAIL.find((x) => n.endsWith(x) && n.length - x.length > 4); return t ? n.slice(0, -t.length) : n }
