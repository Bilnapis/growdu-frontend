import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { getStoredAuthUser } from '@/lib/auth-session'
import { notificationKeys } from './api'
import {
  currentPushSubscription,
  forgetPushDevice,
  getPushBinding,
  savePushSubscription,
  supportsPush,
} from './push-device'

export function NotificationSync() {
  const client = useQueryClient()
  useEffect(() => {
    if (!supportsPush()) return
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
        !binding ||
        !navigator.onLine ||
        Notification.permission !== 'granted'
      )
        return
      const subscription = await currentPushSubscription()
      if (subscription) await savePushSubscription(subscription)
    }
    void reconcile().catch(() => undefined)
    navigator.serviceWorker.addEventListener('message', refresh)
    window.addEventListener('growdu:session-ended', endSession)
    return () => {
      navigator.serviceWorker.removeEventListener('message', refresh)
      window.removeEventListener('growdu:session-ended', endSession)
    }
  }, [client])
  return null
}
