import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<string | { url: string; revision: string | null }>
}

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()
registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html'), {
    allowlist: [/^\/(?:tutor|parent)(?:\/|$)/, /^\/(?:dashboard|login)\/?$/],
  }),
)

self.addEventListener('message', (event) => {
  const data: unknown = event.data
  if (
    typeof data === 'object' &&
    data !== null &&
    'type' in data &&
    data.type === 'SKIP_WAITING'
  )
    void self.skipWaiting()
  if (
    typeof data === 'object' &&
    data !== null &&
    'type' in data &&
    data.type === 'GROWDU_PUSH_CAPABILITIES'
  )
    event.ports[0]?.postMessage('GROWDU_PUSH_READY')
})

function pushText(value: unknown, fallback: string, limit: number) {
  return typeof value === 'string' && value.trim()
    ? value.slice(0, limit)
    : fallback
}
function notificationUrl(value: unknown): string {
  if (typeof value !== 'string') return '/dashboard'
  try {
    const url = new URL(value, self.location.origin)
    if (
      url.origin === self.location.origin &&
      (url.pathname === '/tutor/notifications' ||
        url.pathname === '/parent/notifications')
    )
      return url.pathname + url.search
  } catch {
    /* Fall back to the authenticated notification list. */
  }
  return '/dashboard'
}
self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      let data: unknown
      try {
        data = event.data?.json()
      } catch {
        data = null
      }
      const payload = typeof data === 'object' && data !== null ? data : {}
      const title = pushText(
        'title' in payload ? payload.title : null,
        'Notifikasi GrowDu',
        150,
      )
      const body = pushText(
        'body' in payload ? payload.body : null,
        'Buka GrowDu untuk melihat notifikasi Anda.',
        500,
      )
      const url = notificationUrl('url' in payload ? payload.url : null)
      const tag = pushText(
        'tag' in payload ? payload.tag : null,
        'growdu-notification',
        100,
      )
      await self.registration.showNotification(title, {
        body,
        tag,
        icon: '/icons/pwa-192.png',
        badge: '/icons/pwa-192.png',
        data: { url },
      })
      const windows = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      })
      windows.forEach((client) =>
        client.postMessage({ type: 'NOTIFICATION_RECEIVED' }),
      )
    })(),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const data: unknown = event.notification.data
  const path = notificationUrl(
    typeof data === 'object' && data !== null && 'url' in data
      ? data.url
      : null,
  )
  event.waitUntil(
    (async () => {
      const target = new URL(path, self.location.origin).href
      const windows = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      })
      const existing = windows.find((client) => client.url === target)
      if (existing) await existing.focus()
      else await self.clients.openWindow(target)
    })(),
  )
})
