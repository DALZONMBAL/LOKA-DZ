const CACHE_NAME = 'loka-shell-v2'
const APP_SHELL = ['./', './index.html', './manifest.webmanifest', './loka-icon.svg']

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME)
    await Promise.all(APP_SHELL.map(async path => {
      try {
        const response = await fetch(path, { cache: 'reload' })
        if (response.ok) await cache.put(new URL(path, self.registration.scope), response)
      } catch {
        // Keep installation available if one optional shell resource is offline.
      }
    }))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(name => name.startsWith('loka-shell-') && name !== CACHE_NAME).map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: 'no-store' })
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME)
          await cache.put(new URL('./', self.registration.scope), response.clone())
        }
        return response
      } catch {
        const cached = await caches.match(new URL('./', self.registration.scope))
        return cached || new Response('LOKA DZ est hors connexion. Reconnectez-vous puis relancez l’application.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        })
      }
    })())
    return
  }

  if (url.pathname.includes('/assets/') || url.pathname.endsWith('/loka-icon.svg') || url.pathname.endsWith('/manifest.webmanifest')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME)
      const cached = await cache.match(request)
      if (cached) return cached
      const response = await fetch(request)
      if (response.ok) await cache.put(request, response.clone())
      return response
    })())
  }
})
