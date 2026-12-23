export const releaseVersion='3.3.0'
export const releaseMilestone='3.3'
// When a release went live, in Latvian time, from Cloudflare's deployment history: Google wants the moment and its time zone, not
// only the day. Add one that shows a new page or film, changes the words of an article, or touches every page: first with the time
// you prepare it, corrected once it is live.
export const released={
  '1.0':'2026-10-27T10:09:56+02:00','2.1':'2026-10-28T07:16:58+02:00','2.5.6':'2026-11-06T10:07:01+02:00','2.5.7':'2026-11-06T22:36:44+02:00',
  '3.0':'2026-11-13T21:43:43+02:00','3.3':'2026-12-22T21:31:42+02:00',audit:'2026-12-23T11:18:59+02:00',
} as const
// The last one that touched every page. No page or sitemap entry says it is older.
export const releaseDate=released.audit
// One cache-buster for every /media/ URL in TypeScript, CSS and HTML. It follows the milestone, so
// patch releases that leave media untouched do not invalidate visitors' cached films.
export const mediaVersion=releaseMilestone
