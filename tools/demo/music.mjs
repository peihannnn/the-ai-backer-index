// The film's music, composed and played here, so it belongs to this project and needs no licence: warm chords, a plucked line, a soft beat.
import { writeFileSync } from 'node:fs'
const RATE = 44100, BEAT = 60 / 104, BAR = BEAT * 4
// D, A over C sharp, B minor, G: each a bass note, a chord, and the notes the pluck chooses from.
const CHORDS = [[38, [57, 62, 66, 69, 76], [74, 78, 81, 86, 88]], [37, [57, 61, 64, 69, 76], [73, 76, 81, 85, 88]], [35, [54, 59, 62, 69, 73], [74, 78, 81, 85, 90]], [31, [55, 59, 62, 66, 69], [71, 74, 78, 83, 86]]]
const LINE = [0, 2, 1, 3, 2, 4, 3, 1, 0, 2, 3, 4, 3, 2, 1, 2], hz = (n) => 440 * 2 ** ((n - 69) / 12)
/** Writes a stereo WAV of this many seconds, with a last chord that rings out under the closing card. */
export function music(file, seconds) {
  const n = Math.ceil(seconds * RATE), dry = [new Float32Array(n), new Float32Array(n)], wet = [new Float32Array(n), new Float32Array(n)], bars = Math.max(3, Math.floor((seconds - 4.5) / BAR)), last = bars * BAR
  let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1
  /** Adds one sound: `wave(t)` for `long` seconds from `at`, placed from -1 (left) to 1 (right), with some of it sent to the room. */
  const add = (at, long, pan, room, wave) => { const a = Math.floor(at * RATE), l = Math.cos(((pan + 1) * Math.PI) / 4), r = Math.sin(((pan + 1) * Math.PI) / 4); for (let i = 0; i < long * RATE && a + i < n; i++) { const v = wave(i / RATE); dry[0][a + i] += v * l; dry[1][a + i] += v * r; wet[0][a + i] += v * l * room; wet[1][a + i] += v * r * room } }
  const pad = (at, long, notes, loud) => notes.forEach((m, k) => [-0.5, 0.5].forEach((side) => { const f = hz(m) * (1 + side * 0.004); add(at, long + 1.4, side * 1.4, 0.5, (t) => { const env = Math.min(1, t / 0.7) * Math.min(1, Math.max(0, (long + 1.4 - t) / 1.4)), w = 2 * Math.PI * f * t; return loud * env * (Math.sin(w + k) + 0.32 * Math.sin(2 * w) + 0.12 * Math.sin(3 * w)) }) }))
  const pluck = (at, m, loud, pan) => { const f = hz(m); for (const [late, less, side] of [[0, 1, pan], [BEAT * 0.75, 0.38, -pan], [BEAT * 1.5, 0.17, pan]]) add(at + late, 1.3, side, 0.45, (t) => { const w = 2 * Math.PI * f * t; return loud * less * Math.min(1, t / 0.004) * (Math.sin(w) * Math.exp(-t * 4.2) + 0.45 * Math.sin(2 * w) * Math.exp(-t * 7) + 0.2 * Math.sin(3.01 * w) * Math.exp(-t * 12)) }) }
  const bass = (at, long, m, loud) => { const f = hz(m); add(at, long, 0, 0.04, (t) => { const w = 2 * Math.PI * f * t; return loud * Math.min(1, t / 0.02) * Math.min(1, (long - t) / 0.08) * (Math.sin(w) + 0.35 * Math.sin(2 * w) + 0.1 * Math.sin(3 * w)) }) }
  const kick = (at) => add(at, 0.32, 0, 0.03, (t) => 0.42 * Math.exp(-t * 12) * Math.sin(2 * Math.PI * (48 * t + 3.2 * (1 - Math.exp(-t * 28)))))
  const tick = (at, loud, pan) => { let old = 0; add(at, 0.07, pan, 0.2, (t) => { const x = rnd(), y = x - old; old = x; return loud * y * Math.exp(-t * 75) }) }
  for (let b = 0; b < bars; b++) {
    const at = b * BAR, [low, chord, notes] = CHORDS[b % 4], full = b >= 2
    pad(at, BAR, chord, b ? 0.026 : 0.032)
    for (let i = 0; i < 8; i++) if (full || i % 2 === 0) pluck(at + (i * BEAT) / 2, notes[LINE[(i + (b % 2) * 8) % 16]], (i % 4 ? 0.075 : 0.1) * (full ? 1 : 0.8), i % 2 ? 0.45 : -0.45)
    if (!full) continue
    bass(at, BEAT * 1.4, low, 0.17); bass(at + BEAT * 1.5, BEAT * 1.0, low, 0.13); bass(at + BEAT * 2.5, BEAT * 1.4, low + (b % 2 ? 12 : 7), 0.12)
    for (let i = 0; i < 4; i++) { kick(at + i * BEAT); tick(at + (i + 0.5) * BEAT, 0.05, 0.25); if (b >= 4) tick(at + (i + 0.75) * BEAT, 0.02, -0.3) }
  }
  pad(last, seconds - last - 1.2, CHORDS[0][1], 0.032); bass(last, 3, 38, 0.15); [74, 78, 81, 86, 90].forEach((m, i) => pluck(last + i * 0.13, m, 0.09, (i - 2) / 4))
  // The room: a few echoes of different lengths that feed themselves, then two that blur them.
  wet.forEach((x, side) => { const out = new Float32Array(n); for (const d of [1557, 1617, 1491, 1422, 1277, 1356]) { const size = d * 2 + side * 46, buf = new Float32Array(size); let low = 0; for (let i = 0, p = 0; i < n; i++, p = (p + 1) % size) { const y = buf[p]; low = y * 0.72 + low * 0.28; buf[p] = x[i] + low * 0.8; out[i] += y / 6 } } for (const d of [556, 225]) { const buf = new Float32Array(d); for (let i = 0, p = 0; i < n; i++, p = (p + 1) % d) { const y = buf[p], v = out[i] + y * 0.5; buf[p] = v; out[i] = y - v * 0.5 } } for (let i = 0; i < n; i++) dry[side][i] += out[i] * 0.55 })
  let top = 0; for (const c of dry) for (let i = 0; i < n; i++) { const t = i / RATE; c[i] *= Math.min(1, t / 0.4) * Math.min(1, Math.max(0, (seconds - t) / 2.2)); top = Math.max(top, Math.abs(c[i])) }
  const data = Buffer.alloc(44 + n * 4); data.write('RIFF', 0); data.writeUInt32LE(36 + n * 4, 4); data.write('WAVEfmt ', 8); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(2, 22); data.writeUInt32LE(RATE, 24); data.writeUInt32LE(RATE * 4, 28); data.writeUInt16LE(4, 32); data.writeUInt16LE(16, 34); data.write('data', 36); data.writeUInt32LE(n * 4, 40)
  // Rounded off softly and kept well under full volume: it plays behind words.
  for (let i = 0; i < n; i++) for (const c of [0, 1]) data.writeInt16LE(Math.round(Math.tanh((dry[c][i] / top) * 1.3) / Math.tanh(1.3) * 0.6 * 32767), 44 + i * 4 + c * 2)
  writeFileSync(file, data)
}
