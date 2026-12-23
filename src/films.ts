import { mediaUrl } from './mediaUrl'
import { released } from './release'
// The ten published films, in the order of "The films in words" (siteCopy.about.films.items).
// Durations are read from each file's own header. `uploaded` is the release that first showed the film.
export const films = [
  { file: '/media/forest-reveal.mp4', still: '/media/forest-poster.jpg', seconds: 6.04, uploaded: released['1.0'] },
  { file: '/media/forest-awakening.mp4', still: '/media/forest-awakening-poster.jpg', seconds: 6.04, uploaded: released['2.1'] },
  { file: '/media/forest-understory.mp4', still: '/media/forest-understory.jpg', seconds: 6.04, uploaded: released['2.1'] },
  { file: '/media/portal-02-faststart.mp4', still: '/media/portal-02-first.webp', seconds: 9.96, uploaded: released['3.0'] },
  { file: '/media/portal-03-faststart.mp4', still: '/media/portal-03-first.webp', seconds: 9.96, uploaded: released['3.0'] },
  { file: '/media/portal-04-faststart.mp4', still: '/media/portal-04-first.webp', seconds: 9.96, uploaded: released['3.0'] },
  { file: '/media/portal-05-faststart.mp4', still: '/media/portal-05-first.webp', seconds: 7.85, uploaded: released['3.0'] },
  { file: '/media/portal-06-faststart.mp4', still: '/media/portal-06-first.webp', seconds: 9.96, uploaded: released['3.0'] },
  { file: '/media/portal-07-faststart.mp4', still: '/media/portal-07-first.webp', seconds: 9.96, uploaded: released['3.0'] },
  { file: '/media/forest-breathing.mp4', still: '/media/forest-breathing-poster.jpg', seconds: 6.04, uploaded: released['2.1'] },
].map(film => ({ ...film, file: mediaUrl(film.file), still: mediaUrl(film.still) }))
