import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { localePath, readingPath } from '../src/i18n'
import { fieldNotesPath, noteNumbers, notePath, wallpapersPath } from '../src/forestPaths'
import { aboutPath } from '../src/routes'
import { openOriginalNote } from './originalNote'

// Design audit of 23 December 2026. Each case names the visible defect it guards.
const home = async (page: Page, path = '/') => {
  await page.addInitScript(() => sessionStorage.setItem('piepe-entered', '1'))
  await page.goto(path); await expect(page.locator('.world')).toHaveAttribute('data-intro-state', 'complete')
}
/** Text that is really painted: every visible text node with its box and size. */
const paintedText = (scope: string) => {
  const root = document.querySelector(scope)!, walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), found: { text: string; size: number; x: number; y: number; right: number; bottom: number }[] = []
  while (walker.nextNode()) {
    const node = walker.currentNode, text = node.nodeValue!.trim(), element = node.parentElement!
    if (!text || element.closest('script,style,noscript,.sound-control,.sr-only') || !element.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true, opacityProperty: true })) continue
    const range = document.createRange(); range.selectNodeContents(node)
    for (const box of range.getClientRects()) if (box.width > 2 && box.height > 2) found.push({ text: text.slice(0, 40), size: parseFloat(getComputedStyle(element).fontSize), x: box.left, y: box.top, right: box.right, bottom: box.bottom })
  }
  return found
}

/** The camera trails the scroll by about half a second. Waits until it rests and returns the widest part of the screen that the
    photograph left bare in any frame on the way. On phones a fade into the forest colour covers the picture's foot. */
const cameraRests = (page: Page) => page.evaluate(() => new Promise<number>(resolve => {
  const plane = document.querySelector('.base-camera>.media-plane')!, fade = document.querySelector('.field-fade'), facts = document.querySelector('#fungus-facts')!
  let pose = '', still = 0, since = performance.now(), bare = -Infinity
  const look = () => {
    const picture = plane.getBoundingClientRect(), cover = fade?.getBoundingClientRect(), style = fade && getComputedStyle(fade)
    const faded = !!cover && !!style && style.display !== 'none' && Number(style.opacity) > .9 && cover.top < picture.bottom && cover.bottom >= picture.bottom && cover.left <= 0 && cover.right >= innerWidth
    bare = Math.max(bare, picture.left, picture.top, innerWidth - picture.right, faded ? 0 : Math.min(innerHeight, facts.getBoundingClientRect().top) - picture.bottom)
    const now = [picture.left, picture.top, picture.width, style?.opacity].join(); if (now === pose) still++; else { pose = now; still = 0; since = performance.now() }
    if (still >= 10 && performance.now() - since > 250) resolve(Math.round(bare)); else requestAnimationFrame(look)
  }
  look()
}))

for (const [width, height] of [[768, 1024], [820, 1180], [1024, 1366]] as const) test(`audit: the invitation to look closer stays on an upright ${width}px tablet`, async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true })
  try {
    const page = await context.newPage(); await home(page)
    for (const part of ['.fungus-annotation .annotation-cross', '.fungus-annotation>span:last-child']) {
      await expect.poll(async () => { const box = (await page.locator(part).boundingBox())!; return box.x + box.width }, { message: part }).toBeLessThanOrEqual(width)
      expect((await page.locator(part).boundingBox())!.x, part).toBeGreaterThanOrEqual(0)
    }
  } finally { await context.close() }
})

for (const [width, height] of [[390, 844], [360, 740], [1920, 1080], [2560, 1080]] as const) test(`audit: no edge of the photograph shows while scrolling at ${width}×${height}`, async ({ browser }) => {
  test.setTimeout(60_000)
  const phone = width < 600, context = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone })
  try {
    const page = await context.newPage(); await home(page)
    const end = await page.locator('#fungus-facts').evaluate(element => element.getBoundingClientRect().top + scrollY)
    for (let top = 0; top <= end; top += height / 3) {
      await page.evaluate(value => scrollTo({ top: value, behavior: 'instant' }), top)
      expect(await cameraRests(page), `scrolled ${Math.round(top)}px`).toBeLessThanOrEqual(0)
    }
  } finally { await context.close() }
})

for (const [width, height] of [[390, 844], [768, 1024], [1440, 900], [1440, 700], [2560, 1300]] as const) test(`audit: the vertical chapter line keeps clear of the sound and trail controls at ${width}×${height}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await home(page)
  await page.locator('#understory').evaluate(element => scrollTo({ top: element.getBoundingClientRect().top + scrollY + 2, behavior: 'instant' }))
  await expect(page.locator('.world')).toHaveAttribute('data-scene', 'understory')
  const line = await page.locator('.depth-coordinate').boundingBox()
  if (width < 700) return expect(line).toBeNull()
  for (const control of ['.world>.sound-control', '.world>.site-menu>summary']) {
    const box = (await page.locator(control).boundingBox())!
    expect(line!.y + line!.height <= box.y || line!.x >= box.x + box.width || line!.x + line!.width <= box.x, control).toBe(true)
  }
})

for (const [width, height] of [[390, 844], [320, 568]] as const) test(`audit: the sound control never lies over the field note's words at ${width}px`, async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })
  try {
    const page = await context.newPage(); await home(page); await openOriginalNote(page)
    const sound = page.locator('.discovery-dialog>.sound-control'); await expect(sound).toBeVisible()
    for (const step of [0, .3, .7, 1.4]) {
      await page.locator('.discovery-dialog').evaluate((dialog, by) => { for (const box of [dialog, ...dialog.querySelectorAll('*')]) if (box.scrollHeight > box.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(box).overflowY)) box.scrollTop = innerHeight * by }, step)
      const box = await sound.boundingBox(); if (!box) continue
      const under = (await page.evaluate(paintedText, '.discovery-dialog')).filter(line => line.x < box.x + box.width && line.right > box.x && line.y < box.y + box.height && line.bottom > box.y)
      expect(under.map(line => line.text), `scrolled ${step} screens`).toEqual([])
    }
  } finally { await context.close() }
})

test('audit: no painted text is smaller than 12px, on a phone or a desktop', async ({ page }) => {
  for (const width of [390, 1440]) for (const path of [localePath('lv'), readingPath('lv'), fieldNotesPath('en'), notePath('lv', '003'), notePath('en', '005'), wallpapersPath('lv'), aboutPath('lv')]) {
    await page.setViewportSize({ width, height: 900 }); if (path === '/') await home(page); else await page.goto(path)
    const small = (await page.evaluate(paintedText, 'body')).filter(line => line.size < 12)
    expect(small.map(line => `${line.size} ${line.text}`), `${path} at ${width}`).toEqual([])
  }
})

for (const width of [320, 390, 768, 1024, 1440, 2560]) test(`audit: header, sections and footer share one edge at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 }); await home(page)
  const edges = (selectors: string[]) => page.evaluate(list => list.map(selector => { const box = document.querySelector(selector)!.getBoundingClientRect(); return [Math.round(box.left), Math.round(box.right)] }), selectors)
  const [footer, brand, ...sections] = await edges(['.site-footer-nav', '.site-header .brand', '.facts-spread', '.home-experiences', '.fact-observations', '.wallpaper-choices'])
  expect(Math.abs(brand[0] - footer[0]), 'header').toBeLessThanOrEqual(1)
  // Beside the numbered rail (a mouse, from 700px) the sections stop at least 84px from the right edge.
  const right = width < 700 ? footer[1] : Math.min(footer[1], width - 84)
  for (const [index, box] of sections.entries()) { expect(Math.abs(box[0] - footer[0]), `left ${index}`).toBeLessThanOrEqual(1); if (index < 3) expect(Math.abs(box[1] - right), `right ${index}`).toBeLessThanOrEqual(1); else expect(box[1], 'wallpapers').toBeLessThanOrEqual(right + 1) }
  // The wide reading pages end inside the same margins, and none of them can be pushed sideways.
  for (const [path, wide] of [[fieldNotesPath('lv'), '.knowledge-index'], [wallpapersPath('lv'), '.knowledge-gallery'], [readingPath('lv'), '.xray-experience'], [aboutPath('lv'), '.about-films ol']] as const) {
    await page.goto(path); const [main, footer] = await edges([wide, '.site-footer-nav'])
    expect(main[0], `${path} left`).toBeGreaterThanOrEqual(footer[0] - 1); expect(main[1], `${path} right`).toBeLessThanOrEqual(footer[1] + 1)
    if (width <= 1024) expect(Math.abs(main[0] - footer[0]), `${path} aligned`).toBeLessThanOrEqual(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} sideways`).toBeLessThanOrEqual(0)
  }
})

for (const locale of ['lv', 'en'] as const) test(`audit ${locale}: three reading pages open on a decorative still, and the title stays on the first screen`, async ({ browser }) => {
  for (const [width, height] of [[390, 844], [1440, 900]] as const) {
    const context = await browser.newContext({ viewport: { width, height } }), page = await context.newPage(), stills: string[] = []
    page.on('request', request => { const path = new URL(request.url()).pathname; if (/^\/images\/openings\/(?!.*-card\.)/.test(path)) stills.push(path) })
    try {
      for (const path of [readingPath(locale), fieldNotesPath(locale), aboutPath(locale)]) {
        stills.length = 0; await page.goto(path); const image = page.locator('.reading-opening img')
        await expect(page.locator('.reading-opening')).toHaveAttribute('aria-hidden', 'true'); await expect(image).toHaveAttribute('alt', '')
        await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth), path).toBeGreaterThan(300)
        // One file per page: the upright crop on a phone, the wide one on a desktop.
        expect(stills, path).toHaveLength(1); expect(stills[0]).toMatch(width < 700 ? /-tall\.avif$/ : /-(960|wide)\.avif$/)
        const title = (await page.locator('h1').boundingBox())!; expect(title.y + title.height, path).toBeLessThan(height * .72)
      }
    } finally { await context.close() }
  }
})

test('audit: each field note opens on its own still and its card on the index shows the same place, silent to assistive technology', async ({ page }) => {
  await page.goto(fieldNotesPath('en')); const cards = page.locator('.knowledge-index .note-still img'); await expect(cards).toHaveCount(6)
  for (const [index, id] of noteNumbers.entries()) {
    const card = cards.nth(index); await card.scrollIntoViewIfNeeded(); await expect(card).toHaveAttribute('alt', '')
    await expect.poll(() => card.evaluate((image: HTMLImageElement) => image.complete && image.currentSrc), id).toContain(`/note-${id}-card.`)
  }
  for (const id of noteNumbers) {
    await page.goto(notePath('lv', id)); const image = page.locator('.reading-opening img')
    await expect(page.locator('.reading-opening')).toHaveAttribute('aria-hidden', 'true'); await expect(image).toHaveAttribute('alt', '')
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 300 && element.currentSrc), id).toContain(`/note-${id}-`)
    const title = (await page.locator('h1').boundingBox())!; expect(title.y + title.height, id).toBeLessThan(page.viewportSize()!.height * .72)
    // Photographs only: no drawn picture stands in for one (the rule since 2.5.8.2).
    await expect(page.locator('main svg:not(.direction-arrow)'), id).toHaveCount(0)
  }
})

test('audit: Latvian titles use the drawn caron without changing the width of any word', async ({ page }) => {
  for (const path of [fieldNotesPath('lv'), '/']) {
    if (path === '/') await home(page); else await page.goto(path)
    await page.evaluate(() => document.fonts.ready)
    const widths = await page.evaluate(async () => {
      await Promise.all(['400 80px "Cormorant Caron"', 'italic 400 80px "Cormorant Caron"', '400 80px "Cormorant Garamond"', 'italic 400 80px "Cormorant Garamond"'].map(font => document.fonts.load(font, 'Mežs čaga šķautne')))
      const pen = document.createElement('canvas').getContext('2d')!, measure = (font: string, word: string) => { pen.font = font; return pen.measureText(word).width }
      return { ready: document.fonts.check('80px "Cormorant Caron"', 'ž'), pairs: ['Meža piezīmes', 'čaga', 'šķautne', 'mežs'].flatMap(word => ['', 'italic '].map(style => [measure(`${style}400 80px "Cormorant Caron","Cormorant Garamond"`, word), measure(`${style}400 80px "Cormorant Garamond"`, word)])) }
    })
    expect(widths.ready).toBe(true); for (const [drawn, plain] of widths.pairs) expect(Math.abs(drawn - plain)).toBeLessThan(.5)
    expect(await page.locator('h1').first().evaluate(element => getComputedStyle(element).fontFamily), path).toContain('Cormorant Caron')
  }
})

for (const way of ['down to a chapter', 'back to the top'] as const) test(`audit: letters that arrive late do not stop a link's scroll ${way}`, async ({ page }) => {
  // Hold the page's own letters until the scroll is on its way: measuring the page again used to leave the visitor half-way.
  let arrive = () => {}, held = Promise.resolve()
  const hold = () => { held = new Promise<void>(resolve => { arrive = resolve }) }
  await page.addInitScript(() => sessionStorage.setItem('piepe-entered', '1'))
  await page.route('**/*.woff2', async route => { await held; await route.continue().catch(() => {}) })
  const hydrated = () => expect(page.locator('.world')).not.toHaveClass(/prerendered/), position = () => page.evaluate(() => scrollY)
  if (way === 'back to the top') {
    await page.goto('/en/#return'); await hydrated(); await expect.poll(position).toBeGreaterThan(5000)
    hold(); await page.reload({ waitUntil: 'commit' }); await hydrated(); await expect.poll(position).toBeGreaterThan(5000)
    await page.locator('.site-header .brand').evaluate(link => (link as HTMLElement).click())
  } else {
    hold(); await page.goto('/en/', { waitUntil: 'commit' }); await hydrated()
    await page.evaluate(() => { const link = document.createElement('a'); link.href = '#return'; document.body.append(link); link.click(); link.remove() })
  }
  const start = await position(); await page.waitForFunction(from => Math.abs(scrollY - from) > 200, start); arrive()
  // The letters themselves may change the height of a paragraph on the way, never by a screen.
  await expect.poll(() => page.evaluate(up => up ? scrollY : Math.abs(document.querySelector('#return')!.getBoundingClientRect().top), way === 'back to the top')).toBeLessThan(150)
})

for (const path of ['/', readingPath('lv')]) test(`audit: a phone page keeps its height, and a tap already made, when its code arrives: ${path}`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  let arrive = () => {}; const held = new Promise<void>(resolve => { arrive = resolve })
  await page.addInitScript(() => sessionStorage.setItem('piepe-entered', '1'))
  await page.route(/\/assets\/.*\.js/, async route => { await held; await route.continue().catch(() => {}) })
  await page.goto(path, { waitUntil: 'commit' }); await expect(page.locator('.site-footer')).toBeAttached(); await page.evaluate(() => document.fonts.ready)
  // Without the code one story is open, and a point still opens its own as a plain link.
  const stories = page.locator('[data-xray-story]'), height = () => page.locator('main').evaluate(main => Math.round(main.getBoundingClientRect().height))
  await expect(stories.first()).toBeVisible(); await expect(stories.last()).toBeHidden()
  const before = await height(), target = path === '/' ? '#return' : '#surface-atlas'
  await page.evaluate(href => { const link = document.createElement('a'); link.href = href; document.body.append(link); link.click(); link.remove() }, target)
  await page.waitForFunction(() => scrollY > 150); arrive()
  await expect(page.locator('[data-xray]')).toHaveAttribute('data-enhanced', 'true')
  expect(Math.abs(await height() - before)).toBeLessThan(60)
  await expect.poll(() => page.locator(target).evaluate(section => Math.abs(section.getBoundingClientRect().top))).toBeLessThan(90)
})

test('audit: a picture is kept for a day, whichever folder it comes from', async ({ request }) => {
  for (const file of ['/media/forest-final.jpg', '/images/interactive/xray-bark-surface.jpg', '/images/openings/note-003-wide.webp', '/images/films/01.webp', '/wallpapers/previews/desktop-1600.webp', '/og/home-lv.jpg']) {
    const response = await request.head(file); expect(response.status(), file).toBe(200)
    expect(response.headers()['cache-control'], file).toBe('public, max-age=86400, must-revalidate')
  }
})

for (const [width, height] of [[320, 568], [375, 667], [390, 844], [414, 896]] as const) test(`audit: the sound and trail controls cover no words on arrival at a chapter at ${width}×${height}`, async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })
  try {
    const page = await context.newPage()
    for (const locale of ['lv', 'en'] as const) {
      await home(page, localePath(locale))
      for (const chapter of ['forest', 'understory', 'encounter', 'return']) {
        await page.locator('#' + chapter).evaluate(section => section.scrollIntoView({ behavior: 'instant', block: 'start' }))
        await expect(page.locator('.world')).toHaveAttribute('data-scene', chapter); await cameraRests(page)
        const controls = await Promise.all(['.world>.sound-control', '.world>.site-menu>summary'].map(async control => (await page.locator(control).boundingBox())!))
        const under = (await page.evaluate(paintedText, 'main')).filter(line => controls.some(box => line.x < box.x + box.width - 2 && line.right > box.x + 2 && line.y + 4 < box.y + box.height && line.bottom - 4 > box.y))
        expect(under.map(line => line.text), `${locale} ${chapter}`).toEqual([])
      }
    }
  } finally { await context.close() }
})
