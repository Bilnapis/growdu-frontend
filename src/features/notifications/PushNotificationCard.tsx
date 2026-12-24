import { useEffect, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { getStoredAuthUser } from '@/lib/auth-session'
import { apiRequest, ApiError } from '@/services/api-client'
import { usePwa } from '@/features/pwa/pwa-store'
import { notificationKeys, usePushConfig } from './api'
import { MacNotificationHelp } from './MacNotificationHelp'
import { usePushTestCooldown } from './use-push-test-cooldown'
import {
  currentPushSubscription,
  disablePush,
  enablePush,
  getPushBinding,
  getParentPushPreference,
  saveParentPushPreference,
  supportsPush,
  supportsPushWorker,
} from './push-device'

export function PushNotificationCard({ setup = false }: { setup?: boolean }) {
  const config = usePushConfig()
  const pwa = usePwa()
  const [registration, setRegistration] =
    useState<ServiceWorkerRegistration | null>(null)
  const [needsUpdate, setNeedsUpdate] = useState(false)
  const [permission, setPermission] = useState<NotificationPermission | null>(
    supportsPush() ? Notification.permission : null,
  )
  const device = useQuery({
    queryKey: [...notificationKeys(), 'push-device'],
    queryFn: async () => {
      const subscription = await currentPushSubscription()
      const binding = getPushBinding()
      return subscription &&
        binding !== null &&
        binding.userId === getStoredAuthUser()?.id
        ? binding.id
        : null
    },
    refetchOnWindowFocus: true,
  })
  useEffect(() => {
    if (!supportsPush() || !import.meta.env.PROD) return
    let mounted = true
    void navigator.serviceWorker.ready.then(async (ready) => {
      const compatible = await supportsPushWorker(ready)
      if (mounted) {
        setRegistration(compatible ? ready : null)
        setNeedsUpdate(!compatible)
      }
    })
    const refreshPermission = () => setPermission(Notification.permission)
    window.addEventListener('focus', refreshPermission)
    return () => {
      mounted = false
      window.removeEventListener('focus', refreshPermission)
    }
  }, [])
  const enable = useMutation({
    mutationFn: async (permission: Promise<NotificationPermission>) => {
      if (!config.data?.publicKey || !registration)
        throw new Error(
          'Persiapan aplikasi belum selesai. Muat ulang saat online.',
        )
      const user = getStoredAuthUser()
      const id = await enablePush(
        config.data.publicKey,
        registration,
        permission,
      )
      saveParentPushPreference(user, true)
      return id
    },
    onSettled: () => {
      setPermission(supportsPush() ? Notification.permission : null)
      return device.refetch()
    },
  })
  const disable = useMutation({
    mutationFn: async () => {
      const user = getStoredAuthUser()
      await disablePush()
      saveParentPushPreference(user, false)
    },
    onSettled: () => {
      return device.refetch()
    },
  })
  const { seconds: testRetrySeconds, startCooldown } = usePushTestCooldown(
    getStoredAuthUser()?.id,
    device.data,
  )
  const test = useMutation({
    mutationFn: () => {
      // Persist before sending so refreshing a pending request keeps the delay.
      startCooldown()
      return apiRequest<void>(
        `/notifications/push/subscriptions/${device.data ?? ''}/test`,
        { method: 'POST' },
      )
    },
    onSettled: startCooldown,
  })
  const isAppleMobile =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const needsInstall = isAppleMobile && !pwa.standalone
  const isMacChrome =
    /Mac/.test(navigator.platform) &&
    !isAppleMobile &&
    /Chrome\//.test(navigator.userAgent) &&
    !/Edg\/|OPR\//.test(navigator.userAgent)
  const busy = enable.isPending || disable.isPending || test.isPending
  const active = permission === 'granted' && !!device.data
  let notice: string | null = null
  if (!pwa.online)
    notice =
      'Anda sedang offline. Hubungkan internet untuk mengatur notifikasi.'
  else if (needsInstall)
    notice =
      'Di iPhone/iPad, pasang GrowDu melalui Bagikan → Tambah ke Layar Utama, lalu buka dari ikon GrowDu.'
  else if (!supportsPush())
    notice =
      'Browser ini belum mendukung push. Riwayat notifikasi tetap tersedia melalui ikon lonceng.'
  else if (needsUpdate)
    notice =
      'Perbarui aplikasi melalui bagian Aplikasi GrowDu sebelum mengaktifkan notifikasi.'
  else if (permission === 'denied')
    notice =
      'Izin notifikasi diblokir. Izinkan GrowDu melalui pengaturan browser atau perangkat, lalu kembali ke sini.'
  else if (config.data && !config.data.pushEnabled)
    notice =
      'Push notification belum diaktifkan oleh pengelola GrowDu. Riwayat notifikasi tetap dapat dibuka melalui ikon lonceng.'
  const toggleDisabled =
    busy ||
    !pwa.online ||
    device.isPending ||
    device.isError ||
    (!active &&
      (needsInstall ||
        !supportsPush() ||
        permission === 'denied' ||
        !config.data?.pushEnabled ||
        !registration ||
        config.isError))
  const error = enable.error ?? disable.error ?? test.error
  if (setup) {
    if (
      active ||
      !config.data?.pushEnabled ||
      device.isPending ||
      getParentPushPreference() === 'disabled' ||
      !pwa.online
    )
      return null
    if (needsInstall)
      return (
        <Link
          to="/parent/profile"
          className="text-sm font-semibold text-primary-text underline"
        >
          Cara mengaktifkan notifikasi di iPhone atau iPad
        </Link>
      )
    if (!registration || permission === 'denied' || device.isError) return null
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-3.5">
        <p className="text-sm">
          Terima pengingat kelas, SPP, dan laporan belajar.
        </p>
        <Button
          size="sm"
          disabled={busy}
          onClick={() => enable.mutate(Notification.requestPermission())}
        >
          {enable.isPending ? 'Mengaktifkan…' : 'Izinkan notifikasi'}
        </Button>
        {error ? (
          <p role="alert" className="text-xs text-danger">
            Push belum aktif. Silakan coba lagi.
          </p>
        ) : null}
      </div>
    )
  }
  return (
    <section aria-labelledby="push-enabled-label">
      <div
        className="flex min-h-[66px] w-full items-center gap-3 px-3.5 py-3"
        aria-busy={enable.isPending || disable.isPending}
      >
        <Bell
          className="h-[18px] w-[18px] shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <label
            id="push-enabled-label"
            htmlFor="push-enabled"
            className="block text-sm font-semibold text-foreground"
          >
            Notifikasi di perangkat ini
          </label>
          <div className="mt-[3px]">
            <p
              id="push-enabled-help"
              className="text-[11px] text-muted-foreground"
            >
              Terima notifikasi GrowDu pada browser ini.
            </p>
            {isMacChrome ? <MacNotificationHelp /> : null}
          </div>
          <p role="status" className="sr-only">
            {enable.isPending
              ? 'Mengaktifkan…'
              : disable.isPending
                ? 'Menonaktifkan…'
                : active
                  ? 'Aktif'
                  : 'Nonaktif'}
          </p>
        </div>
        <Switch
          id="push-enabled"
          checked={active}
          disabled={toggleDisabled}
          aria-labelledby="push-enabled-label"
          aria-describedby={
            notice ? 'push-enabled-help push-notice' : 'push-enabled-help'
          }
          onChange={(event) => {
            enable.reset()
            disable.reset()
            test.reset()
            if (event.currentTarget.checked) {
              // Keep the permission prompt directly within the user's gesture.
              enable.mutate(Notification.requestPermission())
            } else {
              disable.mutate()
            }
          }}
        />
      </div>
      {notice ||
      config.isError ||
      device.isError ||
      active ||
      error ||
      test.isSuccess ? (
        <div className="px-3.5 pb-3.5">
          {notice ? (
            <p
              id="push-notice"
              role="status"
              className="mt-3 text-xs leading-relaxed text-muted-foreground"
            >
              {notice}
            </p>
          ) : null}
          {config.isError || device.isError ? (
            <div role="alert" className="mt-3 text-xs">
              <p>Status notifikasi belum dapat dimuat.</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => {
                  void config.refetch()
                  void device.refetch()
                }}
              >
                Coba lagi
              </Button>
            </div>
          ) : null}
          {active ? (
            <Button
              className="mt-4 w-full"
              variant="outline"
              disabled={
                busy ||
                testRetrySeconds > 0 ||
                !pwa.online ||
                !config.data?.pushEnabled
              }
              onClick={() => test.mutate()}
            >
              {test.isPending
                ? 'Mengirim…'
                : testRetrySeconds > 0
                  ? `Coba lagi dalam ${testRetrySeconds} dtk`
                  : 'Kirim Notifikasi Percobaan'}
            </Button>
          ) : null}
          {error ? (
            <p role="alert" className="mt-3 text-xs text-danger">
              {error instanceof ApiError && error.status === 429
                ? 'Terlalu banyak percobaan. Tunggu satu menit sebelum mencoba lagi.'
                : error instanceof Error
                  ? error.message
                  : 'Pengaturan belum tersimpan. Coba lagi.'}
            </p>
          ) : null}
          {test.isSuccess && !error ? (
            <p role="status" className="mt-3 text-xs text-muted-foreground">
              Pesan percobaan sudah diterima layanan push. Periksa notifikasi
              perangkat Anda.
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
