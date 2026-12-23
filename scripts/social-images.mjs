// Build-time 1200×630 social image for every route and language, written to dist/og/.
// Text is set in the site's own typefaces, over existing artwork.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { caronTables, trueType, unwrap } from './fonts.mjs'

// The image library cannot read the web's WOFF files: on Cloudflare's build machine every letter became an empty box.
// Plain TrueType copies are written first, and one font system is chosen so that every machine draws the same picture.
const cache = resolve('node_modules/.cache/piepe-social')
await rm(cache, { recursive: true, force: true }); await mkdir(`${cache}/fonts`, { recursive: true })
for (const [family, subset] of [['cormorant-garamond', 'latin'], ['cormorant-garamond', 'latin-ext'], ['manrope', 'latin'], ['manrope', 'latin-ext']]) {
  await writeFile(`${cache}/fonts/${family}-${subset}.ttf`, trueType(unwrap(await readFile(`node_modules/@fontsource/${family}/files/${family}-${subset}-400-normal.woff`))))
}
await writeFile(`${cache}/fonts/cormorant-caron.ttf`, trueType(await caronTables('normal')))
await writeFile(`${cache}/fonts.conf`, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>${cache}/fonts</dir><cachedir>${cache}/fontconfig</cachedir></fontconfig>`)
// Both must be set before libvips starts.
process.env.FONTCONFIG_FILE = `${cache}/fonts.conf`
process.env.PANGOCAIRO_BACKEND = 'fontconfig'
const { default: sharp } = await import('sharp')

// Not listed here: a field note, which is shared with the still it opens on.
const artwork = {
  home: ['public/media/forest-final.jpg', 'east'], guide: ['public/images/interactive/atlas-pores.jpg', 'centre'], wallpapers: ['public/wallpapers/piepe-ancient-forest-desktop-5120x2880.jpg', 'centre'],
  notes: ['public/media/forest-understory-final.jpg', 'centre'], about: ['public/media/portal-05-first.webp', 'centre'],
}
const escape = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const text = (markup, font, width) => sharp({ text: { text: markup, font, width, rgba: true, dpi: 72, spacing: 6 } }).png().toBuffer({ resolveWithObject: true })
/** The narrowest column that keeps the number of lines, so that no last word stands alone. */
async function balanced(markup, font, width) {
  let best = await text(markup, font, width)
  for (let next = width - 30; next > 240; next -= 30) { const tried = await text(markup, font, next); if (tried.info.height > best.info.height * 1.2 || tried.info.width > next) break; best = tried }
  return best
}
const titleFont = size => `Cormorant Caron,Cormorant Garamond ${size}`
/** Empty boxes are all equally wide, and a missing family falls back to another one: either stops the build. */
async function assertTypefaces() {
  const width = async (letters, font) => (await text(letters, `${font} 60`, 2000)).info.width
  const [narrow, wide, sans, plain, accented] = await Promise.all([width('iiiiii', titleFont('')), width('mmmmmm', titleFont('')), width('mmmmmm', 'Manrope'), width('zzzzzz', titleFont('')), width('žžžžžž', titleFont(''))])
  if (wide < narrow * 1.8 || wide === sans || Math.abs(plain - accented) > 12) throw new Error(`Social images: the site's typefaces were not loaded (${[narrow, wide, sans, plain, accented].join(', ')})`)
}
// Eased shades behind the words and the site's one small light, drawn once.
const stops = (color, list) => list.map(([offset, opacity]) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')
const shade = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs>
  <linearGradient id="s" x1="0" x2="1">${stops('#040f09', [[0, .84], [.3, .76], [.48, .56], [.64, .28], [.82, .07], [1, 0]])}</linearGradient>
  <linearGradient id="f" x1="0" x2="0" y1="1" y2="0">${stops('#040f09', [[0, .62], [.4, .36], [.72, .1], [1, 0]])}</linearGradient>
  <radialGradient id="l">${stops('#e5ad57', [[0, .55], [.18, .32], [.42, .13], [.7, .035], [1, 0]])}</radialGradient></defs>
  <rect width="1200" height="630" fill="url(#s)"/><rect y="330" width="1200" height="300" fill="url(#f)"/><circle cx="88" cy="118" r="62" fill="url(#l)"/><circle cx="88" cy="118" r="7" fill="#f2cd8c"/></svg>`)

export async function renderSocialImages(server, routes) {
  const { messages } = await server.ssrLoadModule('/src/i18n.ts'), { readings } = await server.ssrLoadModule('/src/reading.ts')
  const { collectionCopy, fieldNote } = await server.ssrLoadModule('/src/forestKnowledge.ts'), { siteCopy } = await server.ssrLoadModule('/src/siteCopy.ts')
  const words = (key, locale) => key === 'home' ? [messages[locale].forest, messages[locale].heroThought]
    : key === 'guide' ? [readings[locale].label, readings[locale].heading]
    : key === 'wallpapers' ? ['PIE.PE', collectionCopy[locale].wallpapersHeading]
    : key === 'notes' ? ['PIE.PE', collectionCopy[locale].indexHeading]
    : key === 'about' ? [siteCopy[locale].about.label, siteCopy[locale].about.heading]
    : [`${collectionCopy[locale].noteLabel} ${key.slice(5)}`, fieldNote(locale, key.slice(5)).heading]
  await assertTypefaces(); await mkdir('dist/og', { recursive: true })
  const brand = await text('<span foreground="#f7f2e7">pie<span foreground="#e5ad57">.</span>pe</span>', titleFont(46), 300)
  for (const route of routes) {
    const [source, position] = artwork[route.key] ?? [`public/images/openings/${route.key}-wide.webp`, 'centre']
    const base = await sharp(source).resize(1200, 630, { fit: 'cover', position }).modulate({ brightness: 1.04 }).toBuffer()
    for (const locale of ['lv', 'en']) {
      const [label, heading] = words(route.key, locale)
      const title = await balanced(`<span foreground="#f7f2e7">${escape(heading)}</span>`, titleFont(heading.length > 30 ? 74 : 88), 640)
      const kicker = await text(`<span foreground="#e5ad57" letter_spacing="3200">${escape(label.toUpperCase())}</span>`, 'Manrope 21', 900)
      await sharp(base).composite([
        { input: shade, left: 0, top: 0 }, { input: kicker.data, left: 124, top: Math.round(118 - kicker.info.height / 2) },
        { input: title.data, left: 76, top: Math.round(330 - title.info.height / 2) }, { input: brand.data, left: 76, top: 540 },
      ]).jpeg({ quality: 84, mozjpeg: true }).toFile(`dist/og/${route.key}-${locale}.jpg`)
    }
  }
}
