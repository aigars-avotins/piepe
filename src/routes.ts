import { localePath, readingPath } from './i18n'
import type { Locale } from './i18n'
import { fieldNotesPath, noteNumbers, notePath, wallpapersPath } from './forestPaths'
import type { NoteNumber } from './forestPaths'
import { released, releaseDate } from './release'

/** The one route table: pages, sitemap, social images and structured data are all generated from it. */
export type RouteKey = 'home' | 'guide' | 'wallpapers' | 'notes' | `note-${NoteNumber}` | 'about'
export type SiteRoute = { key: RouteKey; paths: Record<Locale, string>; published: string; modified: string }
export const aboutPath = (locale: Locale) => locale === 'lv' ? '/par-pie-pe/' : '/en/about/'
const pair = (path: (locale: Locale) => string) => ({ lv: path('lv'), en: path('en') })
// The release that first showed each page and, if there was one, the release that last changed an article's own words.
const content: Record<RouteKey, [published: keyof typeof released, reworded?: keyof typeof released]> = {
  home: ['1.0'], guide: ['2.5.6', '3.3'], wallpapers: ['2.5.7'], notes: ['2.5.7'],
  'note-001': ['2.5.7'], 'note-002': ['2.5.7'], 'note-003': ['2.5.7', '3.3'], 'note-004': ['2.5.7'], 'note-005': ['2.5.7'], 'note-006': ['2.5.7', '3.3'],
  about: ['3.3', 'audit'],
}
/** When the page's own words last changed (Article dateModified), as distinct from the sitemap's lastmod. */
export const contentModified = (key: RouteKey) => released[content[key][1] ?? content[key][0]]
const route = (key: RouteKey, paths: Record<Locale, string>): SiteRoute => ({ key, paths, published: released[content[key][0]], modified: contentModified(key) > releaseDate ? contentModified(key) : releaseDate })
export const siteRoutes: SiteRoute[] = [
  route('home', pair(localePath)), route('guide', pair(readingPath)), route('wallpapers', pair(wallpapersPath)), route('notes', pair(fieldNotesPath)),
  ...noteNumbers.map(number => route(`note-${number}`, pair(locale => notePath(locale, number)))),
  route('about', pair(aboutPath)),
]
export const siteRoute = (key: RouteKey) => siteRoutes.find(item => item.key === key)!
export const socialImage = (key: RouteKey, locale: Locale) => `/og/${key}-${locale}.jpg`
export const siteOrigin = 'https://pie.pe'

export function renderSitemap() {
  const urls = siteRoutes.flatMap(item => (['lv', 'en'] as const).map(locale => `  <url><loc>${siteOrigin}${item.paths[locale]}</loc><lastmod>${item.modified.slice(0, 10)}</lastmod>` +
    `<xhtml:link rel="alternate" hreflang="lv" href="${siteOrigin}${item.paths.lv}"/><xhtml:link rel="alternate" hreflang="en" href="${siteOrigin}${item.paths.en}"/><xhtml:link rel="alternate" hreflang="x-default" href="${siteOrigin}${item.paths.lv}"/></url>`))
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`
}
