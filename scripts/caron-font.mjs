// Optional tooling, not part of the build: node scripts/caron-font.mjs
// Cormorant Garamond draws the caron of ž, š and č as a tall, narrow spike, while Ž, Š and Č carry a wide one.
// This writes two tiny fonts with only the three lowercase letters, each keeping its own body and width and taking
// the capital's caron. CSS places them in front of the family through unicode-range. Licence: src/fonts/OFL.txt.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { brotliCompressSync, constants } from 'node:zlib'
import { caronTables, layout, pad } from './fonts.mjs'

function wrap(tables) {
  const { entries, plain } = layout(tables), n = entries.length
  // WOFF2: the tables follow each other unpadded in one Brotli stream; glyf and loca keep their plain form (version 3).
  const known = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp']
  const base128 = value => { const bytes = [value & 127]; while ((value >>>= 7)) bytes.unshift(value & 127 | 128); return bytes }
  const order = entries.filter(([tag]) => tag !== 'loca').flatMap(entry => entry[0] === 'glyf' ? [entry, ['loca', tables.loca]] : [entry])
  const listing = Buffer.from(order.flatMap(([tag, data]) => [known.indexOf(tag) | (tag === 'glyf' || tag === 'loca' ? 0xc0 : 0), ...base128(data.length)]))
  const stream = brotliCompressSync(Buffer.concat(order.map(([, data]) => data)), { params: { [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_FONT, [constants.BROTLI_PARAM_QUALITY]: 11 } })
  const header = Buffer.alloc(48), length = pad(48 + listing.length + stream.length)
  header.write('wOF2', 0, 'latin1'); header.writeUInt32BE(0x00010000, 4); header.writeUInt32BE(length, 8); header.writeUInt16BE(n, 12); header.writeUInt32BE(plain, 16); header.writeUInt32BE(stream.length, 20); header.writeUInt16BE(1, 24)
  return Buffer.concat([header, listing, stream, Buffer.alloc(length - 48 - listing.length - stream.length)])
}
await mkdir('src/fonts', { recursive: true })
for (const style of ['normal', 'italic']) {
  const file = wrap(await caronTables(style))
  await writeFile(`src/fonts/cormorant-caron-400-${style}.woff2`, file); console.log(`${file.length}  src/fonts/cormorant-caron-400-${style}.woff2`)
}
await writeFile('src/fonts/OFL.txt', await readFile('node_modules/@fontsource/cormorant-garamond/LICENSE'))
