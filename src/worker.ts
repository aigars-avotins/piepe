import { mediaSizes } from './media-sizes.ts'

// Only /media/* runs this handler. Other files use Workers Static Assets directly.
interface Environment { ASSETS: { fetch(request: Request): Promise<Response> } }

/** Retains at most a source chunk; cancels upstream as soon as the range is complete. */
function sliceStream(body: ReadableStream<Uint8Array>, start: number, end: number) {
  const reader = body.getReader()
  let position = 0
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        while (true) {
          const { value, done } = await reader.read()
          if (done) { controller.error(new Error('Media ended before its advertised range')); return }
          const from = Math.max(0, start - position)
          const to = Math.min(value.byteLength, end + 1 - position)
          position += value.byteLength
          if (to > from) controller.enqueue(value.subarray(from, to))
          if (position > end) { controller.close(); await reader.cancel(); return }
          if (to > from) return
        }
      } catch (error) { controller.error(error) }
    },
    cancel(reason) { return reader.cancel(reason) },
  })
}

export default {
  async fetch(request: Request, env: Environment): Promise<Response> {
    const range = request.headers.get('Range')
    const ifRange = request.headers.get('If-Range')
    const requestHeaders = new Headers(request.headers)
    requestHeaders.delete('Range'); requestHeaders.delete('If-Range')
    // Phones (marked by boot.js with a cookie) receive the 720p copy of a film under the same URL,
    // so every page, cache key and test keeps one address per film. Unknown or absent copies fall back.
    const url = new URL(request.url), film = url.pathname.endsWith('.mp4')
    const phone = film && /(?:^|;\s*)piepe-film=720(?:;|$)/.test(request.headers.get('Cookie') || '')
    const copy = url.pathname.replace(/\.mp4$/, '-720.mp4')
    if (phone && !url.pathname.endsWith('-720.mp4') && copy in mediaSizes) url.pathname = copy
    const asset = await env.ASSETS.fetch(new Request(url, { method: request.method, headers: requestHeaders }))
    if (asset.status !== 200) return asset
    const headers = new Headers(asset.headers)
    headers.set('Accept-Ranges', 'bytes')
    if (film) headers.append('Vary', 'Cookie')
    const lengthHeader = asset.headers.get('Content-Length')
    const length = lengthHeader ? Number(lengthHeader) : mediaSizes[url.pathname]
    if (Number.isSafeInteger(length) && length >= 0) headers.set('Content-Length', String(length))
    const full = () => new Response(asset.body, { status: 200, headers })
    if (!range || request.method !== 'GET' || !asset.body) return full()
    const match = /^bytes=(\d*)-(\d*)$/.exec(range)
    if (!match || (!match[1] && !match[2])) return full()
    if (ifRange && ifRange !== asset.headers.get('ETag') && ifRange !== asset.headers.get('Last-Modified')) return full()
    // Unknown-size streams can legally ignore Range; never buffer the whole media to discover its length.
    if (!Number.isSafeInteger(length) || length < 0) return full()
    const start = match[1] ? Number(match[1]) : Math.max(0, length - Number(match[2]))
    const end = match[1] ? (match[2] ? Math.min(Number(match[2]), length - 1) : length - 1) : length - 1
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= length || start > end || (!match[1] && Number(match[2]) === 0)) {
      await asset.body.cancel()
      headers.set('Content-Range', `bytes */${length}`); headers.set('Content-Length', '0')
      return new Response(null, { status: 416, headers })
    }
    headers.set('Content-Range', `bytes ${start}-${end}/${length}`)
    headers.set('Content-Length', String(end - start + 1))
    return new Response(sliceStream(asset.body, start, end), { status: 206, headers })
  },
}
