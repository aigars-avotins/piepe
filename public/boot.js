/* global document, matchMedia, Element, screen */
// Paint the same opening frame before React attaches, without hiding no-JS content.
(() => {
  const root = document.documentElement
  root.classList.add('js')
  // A saved legacy mode must not return through a later Back/Forward visit.
  try { localStorage.removeItem('piepe-atmosphere') } catch { /* Storage is optional. */ }
  document.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('.skip-intro')) root.dataset.skipIntro = '1'
  }, { capture: true })
  const connection = navigator.connection
  // Touch-first small screens get 720p films (about a quarter of the data) from the same URLs.
  try {
    const small = Math.min(screen.width, screen.height) <= 600 && matchMedia('(pointer: coarse)').matches
    document.cookie = `piepe-film=${small ? '720' : 'full'}; Path=/media/; Max-Age=31536000; SameSite=Lax; Secure`
  } catch { /* Cookies can be disabled; full-size films still play. */ }
  let entered = false
  try { entered = sessionStorage.getItem('piepe-entered') === '1' } catch { /* Storage can be unavailable. */ }
  if (entered || matchMedia('(prefers-reduced-motion: reduce)').matches || connection?.saveData || ['2g', 'slow-2g'].includes(connection?.effectiveType)) root.classList.add('preference-static')
})()
