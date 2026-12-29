const CACHE_NAME = 'loka-shell-v1'

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME)
    const appEntry = new URL('./', self.registration.scope)
    try {
      const response = await fetch(new Request(appEntry, { cache: 'reload' }))
      if (response.ok) await cache.put(appEntry, response)
    } catch {
      // The app can still install when the first network request is unavailable.
    }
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
  // Never cache Supabase, profile photos, or any other third-party/user data.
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

  // Vite's fingerprinted build assets are safe to cache. New builds use new URLs.
  if (url.pathname.includes('/assets/')) {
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
