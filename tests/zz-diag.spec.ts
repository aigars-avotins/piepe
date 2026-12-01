/* eslint-disable @typescript-eslint/no-explicit-any */
import { test } from '@playwright/test'
// Temporary diagnostic (experiment branch only): trace the awakening film's media events on WebKit.
for (const mode of ['720', 'full'] as const) test(`diag awakening ${mode}`, async ({ page, context }) => {
  test.setTimeout(40000)
  await page.addInitScript(m => { sessionStorage.setItem('piepe-entered', '1'); (window as any).__log = []; const log = (s: string) => (window as any).__log.push(Math.round(performance.now()) + ' ' + s)
    if (m === 'full') Object.defineProperty(screen, 'width', { get: () => 1512 })
    new MutationObserver(() => { const v = document.querySelector<HTMLVideoElement>('video[src*="forest-awakening"]'); if (!v || (v as any).__w) return; (v as any).__w = 1
      for (const e of ['loadstart','loadedmetadata','loadeddata','canplay','canplaythrough','play','playing','waiting','stalled','suspend','error','ended','pause','seeking','seeked','emptied','abort']) v.addEventListener(e, () => log(`${e} rs=${v.readyState} ns=${v.networkState} t=${v.currentTime.toFixed(3)} ${v.videoWidth}x${v.videoHeight} err=${v.error?.code ?? ''}`))
      const tick = () => { log(`tick rs=${v.readyState} t=${v.currentTime.toFixed(3)} paused=${v.paused} rect=${JSON.stringify(v.getBoundingClientRect().toJSON?.() ?? {}).slice(0,60)} op=${getComputedStyle(v).opacity} vis=${getComputedStyle(v).visibility}`); if ((window as any).__log.length < 200) setTimeout(tick, 500) }; tick()
    }).observe(document, { childList: true, subtree: true }) }, mode)
  page.on('response', r => { if (r.url().includes('forest-awakening')) console.log('RESP', r.status(), r.url(), r.headers()['content-range'], r.headers()['content-length']) })
  page.on('requestfailed', r => { if (r.url().includes('forest-awakening')) console.log('REQFAIL', r.url(), r.failure()?.errorText) })
  await page.goto('/en/')
  console.log('cookies', JSON.stringify(await context.cookies()))
  console.log('doc.cookie', await page.evaluate(() => document.cookie))
  await page.getByRole('button', { name: 'Look closer at the fungus', exact: true }).click()
  await page.waitForTimeout(12000)
  console.log(mode, '\n' + (await page.evaluate(() => (window as any).__log.join('\n'))))
})
