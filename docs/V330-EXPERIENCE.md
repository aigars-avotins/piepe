# PIE.PE 3.3 — what changed and why

Scope: the [3.3 Awwwards readiness brief](V330-AWWWARDS-TASK.md). Baseline: 3.2.0 (`0b10d28`); the first part of 3.3 (`9b89b3b`, `93adcdd`) was merged into `main` and is live. 3.3 is live since December 2026. Every push to `main` deploys to production through Cloudflare Workers Builds, so merging is the release step. Test results and limits are in [V330-QA](V330-QA.md); the submission material is in [V330-AWWWARDS-SUBMISSION](V330-AWWWARDS-SUBMISSION.md).

The creative stance of [3.2](V320-AWWWARD-CANDIDATE.md) is unchanged: restraint, native scrolling, no scroll hijack, no WebGL or particle engine, no new framework, the film never pauses for a lesson, sound is never required. No film was regenerated, re-encoded or replaced; every published film and matched frame keeps its hash.

## The audit that shaped the work

All real pages were captured at 390×844, 768×1024, 1440×900 and 2560×1080 in both languages before anything changed (118 screenshots; a selection is in `docs/qa/v330/before/`). What they showed:

- The cinema and the reading pages were each well made but did not read as one site. Reading pages had a mark and a language switch and nothing else; the home page had no way to the reading pages except links deep in the scroll; the home footer was a mark and a pause button.
- On phones the fixed sound pill sat on top of body copy and links in every chapter after the hero.
- There was no page explaining what the site is, how it was made or who made what — the first thing a juror or a curious visitor looks for.
- Every page shared one social image, the sitemap was hand-maintained without dates, and the films had no text equivalent.

## Phase 1 — defects (all sixteen audit items)

| # | Defect | What 3.3 does |
|---|---|---|
| 1 | A hidden tab during buffering latched "Play film again" | The `AbortError` from the component's own `pause()` is ignored (`EnvironmentalFilm.tsx`). |
| 2 | A missing intro film was only caught by the 4 s watchdog | The `<source>` error is heard directly (`IntroFilm.tsx`). |
| 3 | The image fallback always requested a file that never existed | The slot now points at the real 960 px serving copy, is skipped if that copy just failed, and counts as the real picture. |
| 4 | The atlas loupe and lightbox downloaded about 10 MB of originals | The loupe uses the smallest covering copy; the lightbox loads one original (the chosen surface) and sized, lazy copies for the two comparison views. |
| 5 | The portal opened with a 2.9 MB PNG; the quiet world used a 1.9 MB duplicate | Sized AVIF/WebP stills (213 KB and 199 KB at full size); the PNG and the native first frame remain as fallbacks; one URL instead of two identical files. |
| 6 | The brief said about 65 MB of unplayed files were published | **Corrected 1 December 2026:** they were not. A check of production showed that `.assetsignore` already kept the six masters, `forest-mobile.webp` and `aaaa` off Cloudflare (they return 404). Only `field-note.txt` (745 bytes) and the 1.9 MB duplicate still `portal-living-still.webp` were live. 3.3 moves the masters to `source/portal/` and `forest-mobile.webp` to `source/legacy/` (bytes unchanged, manifests updated), so the ignore file is no longer needed, and removes the two live strays. |
| 7 | First paint fetched frames it did not show | No unconditional preload. The boot script preloads the one frame this visit paints; CSS paints it before React supplies the image; the two invisible plates wait until the opening is over. |
| 8 | Stale, inconsistent cache-busters | One `mediaVersion` in `src/release.ts` feeds TypeScript, CSS and HTML; portal media goes through `mediaUrl`; the stray `?v=2.2` is gone. |
| 9 | `404-page` configured, no page built | Designed bilingual `404.html`, now with the shared menu and the small light. Its glow made the page scroll sideways on phones (live since the first 3.3 merge) and pushed the menu off-screen; fixed. |
| 10 | CSP hashed every JSON-LD block | Only the executable boot script is hashed: the line is 290 characters instead of 1,369 and no longer grows. |
| 11 | The build rewrote tracked field notes | The build writes `dist/` only; a test snapshot guards the wording. |
| 12 | Toggles announced state twice | One mechanism: the label carries the state. |
| 13 | Hard-coded "Aplūkot tuvāk", two tab stops for one action | Typed copy that matches the accessible name; the photographic hit area is pointer-only. |
| 14 | Unused copy keys and `snapshot()` | Removed. |
| 15 | README described 2.3 | Rewritten for 3.3. |
| 16 | `scroll-recording.spec.ts` failed locally | It skips cleanly without the live site or Playwright's ffmpeg. |

Two further defects surfaced while fixing these: the test helpers assumed any Mac was running the WebKit project (every Chromium test failed locally on macOS), and five generations of hash-preservation tests could not express an intentional change. Both are fixed; the second with one reviewed ledger, `docs/qa/v330/reviewed-sources.json`, that lists what 3.3 changed, moved or retired.

## Phase 2 — polish, by jury criterion

### Design (40%)

- **One site, not an experience plus a blog.** The same menu, footer and light now frame the cinema, all reading pages, the About page, the 404 page and the portal. The footer is designed to the hero's standard: the closing thought at display size, three short lists, the honest note about the imagery, the mark and the edition.
- **Typographic rhythm on reading pages.** Balanced headings, `text-wrap: pretty` paragraphs, kerning and ligatures on, hanging punctuation where supported. Cormorant Garamond carries every heading and Manrope every label and paragraph, on both sides of the site. Latvian diacritics were checked in headings, the footer and the generated social images.
- **Micro-interactions.** Every control now has hover, focus-visible and pressed states. Arrows on cards and return links move a few pixels in the direction they point; underlines warm to the accent. All hover effects sit behind `(hover: hover) and (pointer: fine)`.
- **Page-to-page transitions.** Cross-document View Transitions: the mark and the menu pill persist while the page dissolves. Browsers without support navigate normally; reduced motion disables it.
- **A deliberate first-load moment.** Before the opening frame arrives there is a single warm point of light where the fungus will be. The frame paints over it, so it masks media readiness without delaying anything, and it needs no script.
- **No custom cursor.** It was considered and rejected by the restraint test: the fungus and every control already change the system pointer, and a custom cursor would add a permanent animated layer over the films.

### Usability (30%)

- **Navigation from anywhere.** "Takas / Trails" is a native `<details>` menu fixed at the lower right on every page and in the portal's top bar: five destinations and both languages. It works without JavaScript; a small script adds Escape, outside-press and focus-out closing.
- **The sound pill no longer covers the chapters.** After the hero it shrinks to its icon at every width (about 46 px instead of about 150 px on phones and about 220 px on desktop). An overlap scan at 1440×900 and 1280×720 found no text under it; on desktop the full pill had passed over eight passages, including "Field note 001".
- **First-visit clarity.** The hero keeps its three signals (the labelled invitation on the fungus, "Enter the fungus" with its six-film hint, the scroll cue); the invitation is now a single tab stop whose visible text matches its accessible name.
- **A text equivalent for the films.** "The films in words" on the About page describes all ten films; the portal links to it.
- **Lighter pages.** The portal (player, thread, styles) is a separate chunk loaded on intent or once the opening has settled; React and GSAP are stable vendor files. The entry script is 116 KB (38 KB gzipped) instead of 459 KB (155 KB) in one file. Study photographs gain AVIF copies four to five times smaller than the WebP ones.
- **Alternative considered:** a conventional header navigation bar. Rejected for the cinema, where the header scrolls away and a row of links would sit on the film; one pill that behaves identically everywhere was preferred.

### Creativity (20%)

The one idea — attention as a small, movable light — now recurs instead of being joined by new effects: the first-light point on load, the light that follows a fine pointer on reading pages and the 404 page, the glowing dot in the menu pill, and the glow that arrives beside a hovered or focused link in the menu and footer. The portal's own movable light is untouched. Sound: the ambience graph and its portal transitions are unchanged; they were reviewed in code only. Nobody listened to the transition into and out of the portal for this release; that is on the owner checklist.

### Content (10%)

- **About / Colophon** at `/par-pie-pe/` and `/en/about/`: the idea, how it is made, the films in words, what is real and what is imagined, the wallpapers, access, tools, type and sound. The Latvian is written as its own text, not translated line by line.
- **Credits and contact are deliberately empty.** `colophonPeople` in `src/siteCopy.ts` renders a "Credits and contact" section as soon as the owner fills it in; no name or address was invented.
- Remaining visible strings that were hard-coded in components now live in the typed copy modules.

### SEO and sharing

- `src/routes.ts` is the single route table. The sitemap (with `lastmod`) is generated from it; the tracked `public/sitemap.xml` is gone.
- A 1200×630 social image per route and language, generated at build time in the site's own typefaces (`dist/og/`).
- Structured data: `WebSite` and dated `WebPage` everywhere; `Article` with `datePublished`/`dateModified` on the guide, the notes and the About page; `BreadcrumbList` on notes (already present); `ImageObject` with licence, credit and AI-made source type on wallpapers; `VideoObject` for the ten films on the home page.
- Web manifest: description, language, scope, a maskable icon and two screenshots.
- Headers: `Cross-Origin-Opener-Policy` and `Cross-Origin-Resource-Policy` added (social images opt out so other sites can embed them). `Strict-Transport-Security` was **not** added: production already sends it from the Cloudflare zone (`max-age=2592000`), and a second copy would duplicate the header. Raising it to one year is a zone setting for the owner.

## Design audit, 23 December 2026

A second look at the live site, page by page, at 320 to 2560 px wide and in both languages. The stance is unchanged and no film was touched. Measurements and tests are in [V330-QA](V330-QA.md#design-audit-23-december-2026).

### Defects found and fixed

| Where | What was wrong | Now |
|---|---|---|
| Share images | **Every title on the live images was a row of empty boxes.** The font system the image library uses on Linux cannot read the site's web fonts, and the build machine has no other font to fall back on; a Mac hides this by using a system font. | The build unpacks the fonts for the image library, checks that each family really draws, and stops if it does not. |
| Links pressed early | **A link pressed while the letters, the images or the page's code were still arriving stopped half-way**, often thousands of pixels short. To measure the page, the scroll library jumps to the top and back, and that ends the browser's smooth scroll; on a phone it would stop a flick too. | The page is measured where it stands (nothing here is pinned, so the jump had no purpose). One line in `useForestMotion.ts`. |
| X-ray, home and guide | All three stories stood open until the code ran, then two closed and the page shrank by about 600 px on a phone, under the reader. | One story is open from the first paint. Without scripts all three stay open, and if the code never arrives each point still opens its story as a plain link. |
| Hero, upright tablets | The invitation on the fungus lay partly outside the screen. | It moves onto the part of the photograph that is still in view. |
| Hero, smallest phones | The trail control covered the invitation's mark at 320×568. | The mark is free and its words stand above it. |
| Encounter | On phones the photograph ended in a straight edge behind the copy; from 1920 px a strip of its left edge was uncovered. | The foot dissolves; the camera travels only as far as the photograph reaches. |
| Chapters | Vertical line under the menu; hard bands where sections met the film; the chapter numbers and that line fell to between 1.3 and 3.9 : 1 against bright frames (4.5 is needed). | Clear of the controls (absent on phones), sections part as a dissolve, and every line passes at six sizes. |
| Sound control | Still lay over the first words of paragraphs on phones, and over the field note. | Sound and trails are one pair in the lower right corner, and a link to a film chapter stops where no word lies under them; in the field note the control sits by the photograph. |
| Field note, phones | The photograph began below a dark band. | It reaches the top of the screen and fades into the page. |
| Portal, phones and tablets | The title crossed the fungus; a dark ellipse stood behind the thread. | The title sits above the fungus; the shade is wide and soft. |
| Reading pages | Header in a visible box; citations alone on a line; arrows touching their words; links and arrows in Arial; pages from 700 to 1300 px wide each had a different margin, and on phones the home page's logo stood 4 px left of every other page's. | One header, one arrow, one margin shared by the logo, the text and the footer. |
| About | Said sound starts only on request and that the site remembers only the introduction. Neither was true. | Both statements describe what the site does. |
| Text under 12 px | Labels, captions and numbers in several places. | 12 px is the floor everywhere. |
| Pictures in `/images/` | Asked for again on every page view: the folder had no caching rule. | Kept for a day, like the films, the wallpapers and the share images. |

### Design changes

- **Light falls off like light.** Every shade behind copy now fades in eased steps from two shared tokens (`--shade-falloff`, `--dissolve`), so no paragraph sits on a visible shape. *Alternative:* a solid panel behind copy; rejected because it hides the film.
- **The reading pages open in the forest.** The guide, the notes index, the six notes and About begin with a still from the site's own imagery that dissolves into the page. It is decorative, one file per page, and the page is complete without it. *Alternative:* text only, as before.
- **A place for each field note.** Each note has its own still, repeated as a small crop on its card in the index and on its share image. The stills follow the note's motif (birches in mist, sun through an oak, rings, moss on dead wood, drops on moss) rather than its species; the one fungus close-up, the rings of note 004, is used as a texture, and every note still says that its images are AI-made and no evidence for identification. Line drawings were tried first and withdrawn: photographs only has been the rule since 2.5.8.2. *Alternative:* notes without pictures, as before.
- **The films as a storyboard.** About shows one frame of each of the ten films beside its description.
- **Latvian letters.** The serif draws a narrow caron that reads as an apostrophe at display size. `ž`, `š` and `č` now carry the wide caron of the same typeface's capitals, in a 1 KB font per style that changes no word's width. *Alternative:* keep the typeface's own form by removing `Cormorant Caron` from `--serif`.
- **Layout.** "What is a bracket fungus?" is a spread, question left and answer right. Wallpaper previews keep their true proportions and stand at one height. Above 2,224 px the margins grow, so header, film copy, sections and footer keep one edge.
- **One light on every control.** The cross-section and deadwood sliders carry the site's small light along a hairline; high-contrast modes keep the system control.
- **The home page ends on its own thought.** Its footer repeated the headline of chapter 03; it now answers it.

## Deliberately left alone

- **The films and their matched frames.** The hero stills stay JPEG frames cut from the films; converting them was not worth the risk to frame continuity.
- **The opening film's length.** The title no longer waits for it (22 December 2026): the wordmark, its label and its thought are in the first paint, before any script, and the film plays behind them. The invitation, the portal entry and the scroll cue still arrive when the film ends, so the opening keeps one gesture.
- **GSAP stays in the first load** (as a separate cacheable file): the scroll camera and the photograph handoff use it from the first interaction, and their timing is covered by strict tests.
- **The field-note dialog stays in the main chunk:** it is part of the server-rendered HTML that search engines read.
- **"Tapetes" and "foni"** are both still used for wallpapers in Latvian; the existing page copy is pinned by content tests and was not rewritten. The menu and footer use "Meža foni", matching the address.

## Before and after

Pairs are in `docs/qa/v330/before/` and `docs/qa/v330/after/` with the same file names. They show 3.3 as first finished, before the title over the film (22 December 2026) and the design audit (23 December 2026).

| View | Before (3.2.0) | After (3.3) |
|---|---|---|
| Hero, 1440×900 | ![](qa/v330/before/lv-1440-home-1-hero.jpg) | ![](qa/v330/after/lv-1440-home-1-hero.jpg) |
| Hero, 2560×1080 | ![](qa/v330/before/en-2560-home-1-hero.jpg) | ![](qa/v330/after/en-2560-home-1-hero.jpg) |
| Home, end of page, 1440×900 | ![](qa/v330/before/lv-1440-home-7-footer.jpg) | ![](qa/v330/after/lv-1440-home-7-footer.jpg) |
| Home, end of page, 390×844 | ![](qa/v330/before/lv-390-home-7-footer.jpg) | ![](qa/v330/after/lv-390-home-7-footer.jpg) |
| Encounter on a phone (sound pill) | ![](qa/v330/before/lv-390-home-3-encounter.jpg) | ![](qa/v330/after/lv-390-home-3-encounter.jpg) |
| Portal threshold, 390×844 | ![](qa/v330/before/lv-390-home-8-portal.jpg) | ![](qa/v330/after/lv-390-home-8-portal.jpg) |
| Field note 003, end, 1440×900 | ![](qa/v330/before/lv-1440-note-end.jpg) | ![](qa/v330/after/lv-1440-note-end.jpg) |
| Field note 003, 768×1024 | ![](qa/v330/before/en-768-note-top.jpg) | ![](qa/v330/after/en-768-note-top.jpg) |
| Guide, 390×844 | ![](qa/v330/before/lv-390-guide-top.jpg) | ![](qa/v330/after/lv-390-guide-top.jpg) |
| About page (new) | — | ![](qa/v330/after/lv-1440-colophon-top.jpg) ![](qa/v330/after/en-390-colophon-top.jpg) |
| Menu open (new) | — | ![](qa/v330/after/en-1440-menu-open.jpg) ![](qa/v330/after/lv-390-menu-open.jpg) |
| 404 page, 390×844 (3.2 had none) | — | ![](qa/v330/after/lv-390-404.jpg) |

All pairs were captured with `scripts/capture-v330.mjs` from local builds of 3.2.0 (`0b10d28`) and this branch, in Chrome, at CSS-pixel scale, then resized to at most 1200 px wide (about 0.8 MB in total).
