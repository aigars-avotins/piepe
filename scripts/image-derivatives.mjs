// Optional tooling, not part of the build: node scripts/image-derivatives.mjs
// Writes additional serving copies beside the audited originals. No original, film or
// film-derived matching frame is modified; committed derivatives are what deploys.
import sharp from 'sharp'
import { stat, readdir, mkdir } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const report = []
async function derive(source, target, width, format, options, crop) {
  const image = (crop ? sharp(source).extract(crop) : sharp(source)).resize({ width, withoutEnlargement: true, kernel: 'lanczos3' })
  await (format === 'avif' ? image.avif(options) : image.webp(options)).toFile(target)
  report.push(`${String((await stat(target)).size).padStart(8)}  ${target}`)
}
/** One picture from inside a film, at the given second. Needs ffmpeg; the film is only read. */
const frame = async (film, seconds) => (await promisify(execFile)('ffmpeg', ['-v', 'error', '-ss', String(seconds), '-i', `public/media/${film}`, '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], { encoding: 'buffer', maxBuffer: 64e6 })).stdout

// `node scripts/image-derivatives.mjs reading` writes only the sets of the reading pages and the wallpaper previews.
const all = process.argv[2] !== 'reading'
await Promise.all(['openings', 'films'].map(name => mkdir(`public/images/${name}`, { recursive: true })))

// Reading pages open on a still of the forest: wide for landscape screens, a 3:4 crop around the subject for upright ones.
// The subject stands to the right of the crop's centre, clear of the title. They sit under shade and dissolve into the page, so they carry less detail than a photograph that is looked at.
// The six notes take theirs from places and textures that follow each note's motif, not its species. Their extra numbers
// are fractions of the source: the 16:9 part used, [left, top, width], and the 4:5 crop for the card, [centre, top, height].
const places = 'public/wallpapers/piepe-', studies = 'public/images/interactive/'
const openings = {
  guide: ['public/media/01_Start.png', .46], notes: ['public/media/forest-understory-final.jpg', .316], about: ['public/media/forest-breathing-final.jpg', .47],
  'note-001': ['public/media/forest-final.jpg', .75, [.06, .17, .83], [.665, .08, .9]],
  'note-002': [studies + 'deadwood-stage-01.jpg', .475, [.36, 0, .62], [.655, .04, .5]],
  'note-003': [places + 'ancient-forest-desktop-5120x2880.jpg', .72, [.5, 0, .5], [.88, 0, .4]],
  'note-004': [studies + 'atlas-smooth.jpg', .6, [0, .12, 1], [.55, .1, .5]],
  'note-005': [places + 'hidden-forest-desktop-5120x2880.jpg', .65, [.2, .2, .8], [.68, .5, .5]],
  'note-006': [await frame('forest-understory.mp4', 2.2), .5, [0, .22, .72], [.385, .36, .52]],
}
await Promise.all(Object.entries(openings).map(async ([name, [source, focus, part, card]]) => {
  const { width, height } = await sharp(source).metadata()
  const box = (left, top, w, h) => ({ left: Math.round(Math.min(Math.max(left, 0), width - w)), top: Math.round(Math.min(Math.max(top, 0), height - h)), width: Math.round(w), height: Math.round(h) })
  const partWidth = part ? Math.min(part[2] * width, height * 16 / 9) : width
  const wide = part ? box(part[0] * width, part[1] * height, partWidth, partWidth * 9 / 16) : { left: 0, top: 0, width, height }
  const tall = box(wide.left + wide.width * focus - wide.height * 3 / 8, wide.top, wide.height * 3 / 4, wide.height)
  const sizes = [['tall', 828, tall], ['960', 960, wide], ['wide', 1920, wide]]
  if (card) sizes.push(['card', 320, box(card[0] * width - card[2] * height * .4, card[1] * height, card[2] * height * .8, card[2] * height)])
  await Promise.all(sizes.flatMap(([suffix, size, area]) => [
    derive(source, `public/images/openings/${name}-${suffix}.avif`, size, 'avif', { quality: suffix === 'card' ? 52 : 46, effort: 6 }, area),
    derive(source, `public/images/openings/${name}-${suffix}.webp`, size, 'webp', { quality: suffix === 'card' ? 76 : 70, effort: 6 }, area),
  ]))
}))

// "The films in words": one small still per film, in the order of src/films.ts. Where the first frame does not show
// what the text describes, the still is taken from inside the film (seconds).
const stills = [['forest-poster.jpg'], ['forest-awakening-poster.jpg'], ['forest-understory-final.jpg'], ['portal-02-faststart.mp4', 7.4], ['portal-03-first.webp'], ['portal-04-first.webp'], ['portal-05-first.webp'], ['portal-06-faststart.mp4', 4.6], ['portal-07-faststart.mp4', 4.6], ['forest-breathing-final.jpg']]
await Promise.all(stills.map(async ([file, seconds], index) => {
  const target = `public/images/films/${String(index + 1).padStart(2, '0')}`
  const source = seconds ? await frame(file, seconds) : `public/media/${file}`
  for (const [format, options] of [['avif', { quality: 50, effort: 6 }], ['webp', { quality: 74, effort: 6 }]]) {
    await sharp(source).resize({ width: 640, height: 360, fit: 'cover', kernel: 'lanczos3' })[format](options).toFile(`${target}.${format}`)
    report.push(`${String((await stat(`${target}.${format}`)).size).padStart(8)}  ${target}.${format}`)
  }
}))

// Wallpaper previews were 800 px wide while the page shows them at up to 1,540 px: sharper copies beside each.
for (const [name, source] of [['desktop', 'piepe-forest-desktop-3840x2160'], ['ancient-forest-desktop', 'piepe-ancient-forest-desktop-5120x2880'], ['hidden-forest-desktop', 'piepe-hidden-forest-desktop-5120x2880']]) {
  await derive(`public/wallpapers/${source}.jpg`, `public/wallpapers/previews/${name}-1600.webp`, 1600, 'webp', { quality: 76, effort: 5 })
}
await derive('public/wallpapers/piepe-forest-desktop-3840x2160.jpg', 'public/wallpapers/previews/desktop-2560.webp', 2560, 'webp', { quality: 72, effort: 5 })
if (!all) { console.log(report.sort().join('\n')); process.exit() }

// Portal threshold: the 2.9 MB PNG stays the last-resort source and the audited original.
for (const width of [960, 1672]) {
  await derive('public/media/01_Start.png', `public/images/portal/threshold-${width}.avif`, width, 'avif', { quality: 62, effort: 6, chromaSubsampling: '4:4:4' })
}
await derive('public/media/01_Start.png', 'public/images/portal/threshold-1672.webp', 1672, 'webp', { quality: 88, effort: 6 })

// Quiet living world: sized copies of the reviewed native first frame of film 05.
for (const width of [960, 1920]) {
  await derive('public/media/portal-05-first.webp', `public/images/portal/living-${width}.avif`, width, 'avif', { quality: 58, effort: 6 })
  await derive('public/media/portal-05-first.webp', `public/images/portal/living-${width}.webp`, width, 'webp', { quality: 82, effort: 6 })
}

// Study photographs: AVIF beside every existing WebP serving width.
const responsive = 'public/images/interactive/responsive'
for (const file of (await readdir(responsive)).filter(name => name.endsWith('.webp')).sort()) {
  const [, name, width] = /^(.+)-(\d+)\.webp$/.exec(file)
  await derive(`public/images/interactive/${name}.jpg`, `${responsive}/${name}-${width}.avif`, Number(width), 'avif', { quality: 55, effort: 6 })
}
console.log(report.join('\n'))
