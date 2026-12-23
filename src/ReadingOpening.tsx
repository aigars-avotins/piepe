import type { NoteNumber } from './forestPaths'

/** A still of the forest behind a reading page's title. It carries no information, so it has no alternative text;
    the page is complete without it. Derivatives: scripts/image-derivatives.mjs. */
const stills = {
  guide: [1672, 941], notes: [1900, 988], about: [1920, 1080],
  'note-001': [1594, 896], 'note-002': [1706, 960], 'note-003': [1920, 1080], 'note-004': [1920, 1080], 'note-005': [1920, 1080], 'note-006': [1368, 770],
} as const
export default function ReadingOpening({ name }: { name: keyof typeof stills }) {
  const [width, height] = stills[name], file = (suffix: string, format: string) => `/images/openings/${name}-${suffix}.${format}`
  return <div className="reading-opening" data-still={name} aria-hidden="true"><picture>
    {(['avif', 'webp'] as const).map(format => <source key={'tall-' + format} media="(max-aspect-ratio:4/5)" type={'image/' + format} srcSet={file('tall', format)} />)}
    <source type="image/avif" srcSet={`${file('960', 'avif')} 960w, ${file('wide', 'avif')} ${width}w`} sizes="100vw" />
    <img src={file('960', 'webp')} srcSet={`${file('960', 'webp')} 960w, ${file('wide', 'webp')} ${width}w`} sizes="100vw" alt="" width={width} height={height} fetchPriority="high" decoding="async" />
  </picture></div>
}

/** The same still, cropped for the note's card on the index. */
export const NoteStill = ({ number }: { number: NoteNumber }) => <picture className="note-still">
  <source type="image/avif" srcSet={`/images/openings/note-${number}-card.avif`} />
  <img src={`/images/openings/note-${number}-card.webp`} alt="" width="320" height="400" loading="lazy" decoding="async" />
</picture>
