import {
  getStoredAccessToken,
  getStoredAuthUser,
  type AuthUser,
} from '@/lib/auth-session'
import { apiRequest, ApiError } from '@/services/api-client'

const bindingKey = 'growdu.push.binding'
type PushBinding = { userId: string; id: string }

function parentPreferenceKey(user: AuthUser | null) {
  return user?.role === 'parent'
    ? `growdu.push.preference.${user.tenantId}.${user.id}`
    : null
}

export function getParentPushPreference() {
  const key = parentPreferenceKey(getStoredAuthUser())
  return key ? localStorage.getItem(key) : null
}

export function saveParentPushPreference(
  user: AuthUser | null,
  enabled: boolean,
) {
  const key = parentPreferenceKey(user)
  if (key) localStorage.setItem(key, enabled ? 'enabled' : 'disabled')
}

export function getPushBinding(): PushBinding | null {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(bindingKey) ?? 'null')
    return typeof raw === 'object' &&
      raw !== null &&
      'userId' in raw &&
      typeof raw.userId === 'string' &&
      'id' in raw &&
      typeof raw.id === 'string'
      ? { userId: raw.userId, id: raw.id }
      : null
  } catch {
    return null
  }
}
export function supportsPush() {
  return (
    window.isSecureContext &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}
export async function supportsPushWorker(
  registration: ServiceWorkerRegistration,
): Promise<boolean> {
  if (!registration.active) return false
  return new Promise((resolve) => {
    const channel = new MessageChannel()
    const timer = window.setTimeout(() => {
      channel.port1.close()
      resolve(false)
    }, 1000)
    channel.port1.onmessage = (event: MessageEvent<unknown>) => {
      clearTimeout(timer)
      channel.port1.close()
      resolve(event.data === 'GROWDU_PUSH_READY')
    }
    registration.active?.postMessage({ type: 'GROWDU_PUSH_CAPABILITIES' }, [
      channel.port2,
    ])
  })
}
export async function currentPushSubscription() {
  if (!supportsPush()) return null
  const registration = await navigator.serviceWorker.getRegistration('/')
  return registration?.pushManager.getSubscription() ?? null
}
export async function savePushSubscription(subscription: PushSubscription) {
  const user = getStoredAuthUser()
  const token = getStoredAccessToken()
  if (!user) throw new Error('Silakan login kembali.')
  const result = await apiRequest<{ id: string }>(
    '/notifications/push/subscriptions',
    { method: 'PUT', body: subscription.toJSON() },
  )
  if (getStoredAuthUser()?.id !== user.id || getStoredAccessToken() !== token) {
    await subscription.unsubscribe()
    throw new Error(
      'Akun telah berubah. Aktifkan notifikasi dari akun saat ini.',
    )
  }
  localStorage.setItem(
    bindingKey,
    JSON.stringify({ userId: user.id, id: result.id }),
  )
  return result.id
}
export async function enablePush(
  publicKey: string,
  registration: ServiceWorkerRegistration,
  permissionRequest: Promise<NotificationPermission>,
) {
  const user = getStoredAuthUser()
  const token = getStoredAccessToken()
  const permission = await permissionRequest
  if (permission !== 'granted')
    throw new Error(
      'Izin notifikasi belum diberikan. Anda tetap dapat melihat riwayat di halaman Notifikasi.',
    )
  function verifySession() {
    if (!user || getStoredAccessToken() !== token)
      throw new Error(
        'Akun telah berubah. Aktifkan notifikasi dari akun saat ini.',
      )
  }
  verifySession()
  const padding = '='.repeat((4 - (publicKey.length % 4)) % 4)
  const raw = atob((publicKey + padding).replace(/-/g, '+').replace(/_/g, '/'))
  const key = Uint8Array.from(raw, (character) => character.charCodeAt(0))
  let subscription = await registration.pushManager.getSubscription()
  verifySession()
  const binding = getPushBinding()
  if (subscription && binding?.userId !== user?.id) {
    await subscription.unsubscribe()
    subscription = null
  }
  verifySession()
  subscription ??= await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key,
  })
  try {
    verifySession()
    return await savePushSubscription(subscription)
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      await subscription.unsubscribe()
      const replacement = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: key,
      })
      if (getStoredAccessToken() !== token) {
        await replacement.unsubscribe()
        throw new Error(
          'Akun telah berubah. Aktifkan notifikasi dari akun saat ini.',
          { cause: error },
        )
      }
      return savePushSubscription(replacement)
    }
    await subscription.unsubscribe()
    if (getStoredAccessToken() === token) localStorage.removeItem(bindingKey)
    throw error
  }
}
export async function disablePush() {
  const binding = getPushBinding()
  const subscription = await currentPushSubscription()
  if (binding !== null && binding.userId === getStoredAuthUser()?.id) {
    try {
      await apiRequest<void>(
        `/notifications/push/subscriptions/${binding.id}`,
        {
          method: 'DELETE',
        },
      )
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 404)) throw error
    }
  }
  if (subscription) await subscription.unsubscribe()
  localStorage.removeItem(bindingKey)
}
export async function forgetPushDevice() {
  localStorage.removeItem(bindingKey)
  try {
    await (await currentPushSubscription())?.unsubscribe()
  } catch {
    /* Server also checks session revocation before sending. */
  }
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.getRegistration('/')
      const shown = await registration?.getNotifications()
      shown?.forEach((notification) => notification.close())
    } catch {
      /* Logout must complete even when the browser worker is unavailable. */
    }
  }
}
