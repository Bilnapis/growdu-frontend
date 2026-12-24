import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { getStoredAuthUser } from '@/lib/auth-session'
import { notificationKeys, usePushConfig } from './api'
import {
  currentPushSubscription,
  enablePush,
  forgetPushDevice,
  getParentPushPreference,
  getPushBinding,
  savePushSubscription,
  supportsPush,
  supportsPushWorker,
} from './push-device'

export function NotificationSync() {
  const client = useQueryClient()
  const config = usePushConfig()
  const publicKey = config.data?.pushEnabled ? config.data.publicKey : null
  const user = getStoredAuthUser()
  const userId = user?.id
  const parent = user?.role === 'parent'
  useEffect(() => {
    if (!supportsPush()) return
    let active = true
    const keys = notificationKeys()
    const refresh = (event: MessageEvent<unknown>) => {
      const data = event.data
      if (
        typeof data === 'object' &&
        data !== null &&
        'type' in data &&
        data.type === 'NOTIFICATION_RECEIVED'
      )
        void client.invalidateQueries({ queryKey: keys })
    }
    const endSession = () => {
      void forgetPushDevice()
    }
    const reconcile = async () => {
      const binding = getPushBinding()
      if (binding && binding.userId !== getStoredAuthUser()?.id) {
        await forgetPushDevice()
        return
      }
      if (
        !navigator.onLine ||
        Notification.permission !== 'granted' ||
        !publicKey
      )
        return
      if (parent && getParentPushPreference() === 'disabled') return
      const subscription = await currentPushSubscription()
      if (!active || userId !== getStoredAuthUser()?.id) return
      if (binding && subscription) {
        await savePushSubscription(subscription)
      } else if (parent && getParentPushPreference() === 'enabled') {
        const registration = await navigator.serviceWorker.getRegistration('/')
        if (
          !registration ||
          !(await supportsPushWorker(registration)) ||
          !active ||
          userId !== getStoredAuthUser()?.id ||
          getParentPushPreference() !== 'enabled'
        )
          return
        await enablePush(publicKey, registration, Promise.resolve('granted'))
      }
      await client.invalidateQueries({ queryKey: [...keys, 'push-device'] })
    }
    void reconcile().catch(() => undefined)
    navigator.serviceWorker.addEventListener('message', refresh)
    window.addEventListener('growdu:session-ended', endSession)
    const reconnect = () => {
      void reconcile().catch(() => undefined)
    }
    window.addEventListener('online', reconnect)
    return () => {
      active = false
      navigator.serviceWorker.removeEventListener('message', refresh)
      window.removeEventListener('growdu:session-ended', endSession)
      window.removeEventListener('online', reconnect)
    }
  }, [client, parent, publicKey, userId])
  return null
}
