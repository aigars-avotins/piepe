// Small font tools for the build and for scripts/caron-font.mjs: read a WOFF file, take the site's three wide-caron
// letters from Cormorant Garamond, and write plain TrueType. Node only, no font library.
import { readFile } from 'node:fs/promises'
import { inflateSync } from 'node:zlib'

const letters = [['č', 'Č'], ['š', 'Š'], ['ž', 'Ž']]
const spread = { x: .9, y: .98 }, bottom = 486 // the caron stands this far above the baseline, in 1/1000 em

/** The tables of a WOFF 1.0 file, uncompressed. */
export function unwrap(file) {
  const tables = {}
  for (let i = 0; i < file.readUInt16BE(12); i++) {
    const at = 44 + i * 20, offset = file.readUInt32BE(at + 4), packed = file.readUInt32BE(at + 8), size = file.readUInt32BE(at + 12), data = file.subarray(offset, offset + packed)
    tables[file.toString('latin1', at, at + 4)] = packed < size ? inflateSync(data) : Buffer.from(data)
  }
  return tables
}
function glyphId(cmap, code) {
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const at = cmap.readUInt32BE(4 + i * 8 + 4)
    if (cmap.readUInt16BE(at) !== 4) continue
    const count = cmap.readUInt16BE(at + 6) / 2, end = at + 14, start = end + count * 2 + 2, delta = start + count * 2, range = delta + count * 2
    for (let s = 0; s < count; s++) {
      const first = cmap.readUInt16BE(start + s * 2), offset = cmap.readUInt16BE(range + s * 2)
      if (code < first || code > cmap.readUInt16BE(end + s * 2)) continue
      const id = offset ? cmap.readUInt16BE(range + s * 2 + offset + (code - first) * 2) : code
      return id ? (id + cmap.readInt16BE(delta + s * 2)) & 0xffff : 0
    }
  }
  return 0
}
/** Contours of a simple glyph as absolute points. */
function outline({ head, loca, glyf }, id) {
  const long = head.readInt16BE(50), offset = i => long ? loca.readUInt32BE(i * 4) : loca.readUInt16BE(i * 2) * 2
  const data = glyf.subarray(offset(id), offset(id + 1)), contours = data.readInt16BE(0)
  if (contours < 1) throw new Error('Expected a simple glyph')
  const ends = Array.from({ length: contours }, (_, i) => data.readUInt16BE(10 + i * 2)), total = ends.at(-1) + 1
  let at = 10 + contours * 2; at += 2 + data.readUInt16BE(at)
  const flags = []
  while (flags.length < total) { const flag = data[at++]; flags.push(flag); if (flag & 8) for (let n = data[at++]; n > 0; n--) flags.push(flag) }
  const axis = (short, same) => { let value = 0; return flags.map(flag => { if (flag & short) value += flag & same ? data[at++] : -data[at++]; else if (!(flag & same)) { value += data.readInt16BE(at); at += 2 } return value }) }
  const x = axis(2, 16), y = axis(4, 32), points = flags.map((flag, i) => ({ on: flag & 1, x: x[i], y: y[i] }))
  return ends.map((end, i) => points.slice(i ? ends[i - 1] + 1 : 0, end + 1))
}
const low = contour => Math.min(...contour.map(p => p.y)), apex = contour => contour.reduce((a, b) => b.y < a.y ? b : a).x
function encode(contours) {
  const points = contours.flat(), xs = points.map(p => p.x), ys = points.map(p => p.y), header = Buffer.alloc(10 + contours.length * 2 + 2)
  header.writeInt16BE(contours.length, 0);[Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].forEach((v, i) => header.writeInt16BE(v, 2 + i * 2))
  let last = -1; contours.forEach((c, i) => header.writeUInt16BE(last += c.length, 10 + i * 2))
  const words = values => { const b = Buffer.alloc(values.length * 2); values.forEach((v, i) => b.writeInt16BE(v - (i ? values[i - 1] : 0), i * 2)); return b }
  const glyph = Buffer.concat([header, Buffer.from(points.map(p => p.on ? 1 : 0)), words(xs), words(ys)])
  return { data: Buffer.concat([glyph, Buffer.alloc((4 - glyph.length % 4) % 4)]), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
}
/** The modified font carries its own name and keeps the original copyright and licence records. */
function nameTable(source, style) {
  const keep = new Map(), strings = source.readUInt16BE(4)
  for (let i = 0; i < source.readUInt16BE(2); i++) { const [platform, , , id, length, offset] = Array.from({ length: 6 }, (_, k) => source.readUInt16BE(6 + i * 12 + k * 2)); if (platform === 3) keep.set(id, source.subarray(strings + offset, strings + offset + length)) }
  const own = { 1: 'Cormorant Caron', 2: style === 'italic' ? 'Italic' : 'Regular', 4: `Cormorant Caron ${style === 'italic' ? 'Italic' : 'Regular'}`, 6: `CormorantCaron-${style === 'italic' ? 'Italic' : 'Regular'}` }
  const records = [0, 1, 2, 4, 6, 13, 14].map(id => [id, own[id] ? Buffer.from(own[id], 'utf16le').swap16() : keep.get(id)]).filter(([, value]) => value)
  const head = Buffer.alloc(6 + records.length * 12); head.writeUInt16BE(records.length, 2); head.writeUInt16BE(head.length, 4)
  let at = 0; records.forEach(([id, value], i) => { [3, 1, 0x409, id, value.length, at].forEach((v, k) => head.writeUInt16BE(v, 6 + i * 12 + k * 2)); at += value.length })
  return Buffer.concat([head, ...records.map(([, value]) => value)])
}
/** The font of three letters, as plain tables. */
export async function caronTables(style) {
  const source = unwrap(await readFile(`node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-ext-400-${style}.woff`))
  const count = source.hhea.readUInt16BE(34), advance = id => source.hmtx.readUInt16BE(Math.min(id, count - 1) * 4)
  const glyphs = letters.map(([small, capital]) => {
    const id = glyphId(source.cmap, small.codePointAt(0)), [body, spike] = outline(source, id).sort((a, b) => low(a) - low(b))
    const wide = outline(source, glyphId(source.cmap, capital.codePointAt(0))).sort((a, b) => low(b) - low(a))[0], tip = apex(wide), foot = low(wide), centre = apex(spike)
    return { code: small.codePointAt(0), advance: advance(id), ...encode([body, wide.map(p => ({ on: p.on, x: Math.round(centre + (p.x - tip) * spread.x), y: Math.round(bottom + (p.y - foot) * spread.y) }))]) }
  })
  const all = [{ advance: 500, data: Buffer.alloc(0), box: [0, 0, 0, 0] }, ...glyphs], n = all.length
  const loca = Buffer.alloc((n + 1) * 4); let at = 0; all.forEach((g, i) => { loca.writeUInt32BE(at, i * 4); at += g.data.length }); loca.writeUInt32BE(at, n * 4)
  const hmtx = Buffer.alloc(n * 4); all.forEach((g, i) => { hmtx.writeUInt16BE(g.advance, i * 4); hmtx.writeInt16BE(g.box[0], i * 4 + 2) })
  const head = Buffer.from(source.head); head.writeInt16BE(1, 50); head.writeUInt32BE(0, 8); head.writeUInt16BE(head.readUInt16BE(16) | 0x0800, 16)
  const hhea = Buffer.from(source.hhea); hhea.writeUInt16BE(n, 34)
  const maxp = Buffer.from(source.maxp); maxp.writeUInt16BE(n, 4)
  const post = Buffer.from(source.post.subarray(0, 32)); post.writeUInt32BE(0x00030000, 0)
  const segments = [...glyphs.map((g, i) => [g.code, i + 1]), [0xffff, 0]], c = segments.length, sub = Buffer.alloc(16 + c * 8), power = 2 ** Math.floor(Math.log2(c))
  ;[4, sub.length, 0, c * 2, power * 2, Math.log2(power), (c - power) * 2].forEach((v, i) => sub.writeUInt16BE(v, i * 2))
  segments.forEach(([code, id], i) => { sub.writeUInt16BE(code, 14 + i * 2); sub.writeUInt16BE(code, 16 + c * 2 + i * 2); sub.writeUInt16BE(code === 0xffff ? 1 : (id - code) & 0xffff, 16 + c * 4 + i * 2) })
  const cmap = Buffer.concat([Buffer.from([0, 0, 0, 1, 0, 3, 0, 1, 0, 0, 0, 12]), sub])
  return { 'OS/2': source['OS/2'], cmap, gasp: source.gasp, glyf: Buffer.concat(all.map(g => g.data)), head, hhea, hmtx, loca, maxp, name: nameTable(source.name, style), post }
}
const checksum = data => { let sum = 0; for (let i = 0; i < data.length; i += 4) sum = (sum + ((data[i] << 24 | (data[i + 1] || 0) << 16 | (data[i + 2] || 0) << 8 | (data[i + 3] || 0)) >>> 0)) >>> 0; return sum }
export const pad = size => (size + 3) & ~3
/** Table directory, checksums and size of the uncompressed font; sets the whole-font checksum in `head`. */
export function layout(tables) {
  const entries = Object.entries(tables).sort(([a], [b]) => a < b ? -1 : 1), n = entries.length
  tables.head.writeUInt32BE(0, 8)
  // The whole-font checksum covers the uncompressed directory as well.
  const directory = Buffer.alloc(12 + n * 16), power = 2 ** Math.floor(Math.log2(n)); directory.writeUInt32BE(0x00010000, 0);[n, power * 16, Math.log2(power), (n - power) * 16].forEach((v, i) => directory.writeUInt16BE(v, 4 + i * 2))
  let plain = directory.length; entries.forEach(([tag, data], i) => { directory.write(tag, 12 + i * 16, 'latin1'); directory.writeUInt32BE(checksum(data), 16 + i * 16); directory.writeUInt32BE(plain, 20 + i * 16); directory.writeUInt32BE(data.length, 24 + i * 16); plain += pad(data.length) })
  const sums = entries.map(([, data]) => checksum(data)); tables.head.writeUInt32BE((0xb1b0afba - sums.reduce((a, b) => (a + b) >>> 0, checksum(directory))) >>> 0, 8)
  return { directory, entries, plain }
}
/** A plain TrueType file, which every font system reads; WOFF is for browsers. */
export function trueType(tables) {
  const { directory, entries } = layout(tables)
  return Buffer.concat([directory, ...entries.flatMap(([, data]) => [data, Buffer.alloc(pad(data.length) - data.length)])])
}
