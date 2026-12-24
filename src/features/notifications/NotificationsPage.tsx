import { useEffect, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Bell, CheckCheck } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { TutorPageHeader } from '@/components/TutorPageHeader'
import {
  getNotification,
  useNotifications,
  useReadNotifications,
  useUnreadCount,
} from './api'

const timestamp = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
})

export function NotificationsPage({
  audience = 'tutor',
}: {
  audience?: 'tutor' | 'parent'
}) {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const unreadOnly = params.get('filter') === 'unread'
  const pageParam = Number(params.get('page') ?? '1')
  const page = Number.isSafeInteger(pageParam) && pageParam > 0 ? pageParam : 1
  const query = useNotifications(page, unreadOnly)
  const count = useUnreadCount()
  const read = useReadNotifications()
  const parent = audience === 'parent'
  const [unavailable, setUnavailable] = useState(false)
  const handledOpen = useRef<string | null>(null)
  const open = useMutation({
    mutationFn: async (id: string) => {
      const detail = await getNotification(id)
      await read.mutateAsync(id)
      return detail
    },
    onSuccess: (detail) => {
      const target = detail.targetUrl
      const validTarget = parent
        ? target &&
          /^\/parent\/(sessions\/[^/?#]+|invoices\/[^/?#]+|reports\/[^/?#]+\/[^/?#]+\?period=\d{4}-\d{2})$/.test(
            target,
          )
        : target?.startsWith('/tutor/sessions?')
      if (target && validTarget) {
        void navigate(target, { replace: params.has('open') })
      } else {
        setUnavailable(true)
        setParams(
          (previous) => {
            const next = new URLSearchParams(previous)
            next.delete('open')
            return next
          },
          { replace: true },
        )
      }
    },
  })
  const openId = params.get('open')
  const openNotification = open.mutate
  useEffect(() => {
    if (!openId || handledOpen.current === openId) return
    handledOpen.current = openId
    openNotification(openId)
  }, [openId, openNotification])

  function changePage(nextPage: number, nextUnread = unreadOnly) {
    const next = new URLSearchParams()
    if (nextUnread) next.set('filter', 'unread')
    if (nextPage > 1) next.set('page', String(nextPage))
    setParams(next)
  }
  return (
    <main className="min-h-dvh bg-background pb-6 text-foreground">
      <div className="mx-auto w-full max-w-[390px]">
        <TutorPageHeader title="Notifikasi" backTo={`/${audience}/dashboard`} />
        <div className="space-y-4 px-4 py-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {count.data
                ? `${count.data.count} belum dibaca`
                : 'Riwayat notifikasi'}
            </p>
            <Button
              variant="outline"
              size="sm"
              disabled={read.isPending || !count.data?.count}
              onClick={() => read.mutate(null)}
            >
              <CheckCheck className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {read.isPending && read.variables === null
                ? 'Menyimpan…'
                : 'Tandai semua dibaca'}
            </Button>
          </div>
          <div className="flex gap-2" aria-label="Filter notifikasi">
            <Button
              size="sm"
              variant={unreadOnly ? 'outline' : 'default'}
              aria-pressed={!unreadOnly}
              onClick={() => changePage(1, false)}
            >
              Semua
            </Button>
            <Button
              size="sm"
              variant={unreadOnly ? 'default' : 'outline'}
              aria-pressed={unreadOnly}
              onClick={() => changePage(1, true)}
            >
              Belum dibaca
            </Button>
          </div>
          {read.isError ? (
            <p role="alert" className="text-sm text-danger">
              Status dibaca belum tersimpan. Silakan coba lagi.
            </p>
          ) : null}
          {open.isError ? (
            <div role="alert" className="rounded-xl border bg-card p-4 text-sm">
              <p>Notifikasi belum dapat dibuka atau sudah tidak tersedia.</p>
              {open.variables ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => open.mutate(open.variables ?? '')}
                >
                  Coba lagi
                </Button>
              ) : null}
            </div>
          ) : null}
          {unavailable ? (
            <div
              role="status"
              className="rounded-xl border bg-card p-4 text-sm"
            >
              {parent
                ? 'Detail notifikasi ini sudah tidak tersedia untuk akun Anda.'
                : 'Sesi ini tidak lagi tersedia untuk akun Anda.'}{' '}
              {!parent ? (
                <Link
                  className="font-semibold text-primary-text underline"
                  to="/tutor/sessions"
                >
                  Lihat jadwal
                </Link>
              ) : null}
            </div>
          ) : null}
          {query.isPending ? (
            <p
              role="status"
              className="py-8 text-center text-sm text-muted-foreground"
            >
              Memuat notifikasi…
            </p>
          ) : null}
          {query.isError ? (
            <div
              role="alert"
              className="rounded-xl border bg-card p-5 text-center"
            >
              <p className="text-sm">
                Notifikasi belum dapat dimuat. Periksa koneksi Anda.
              </p>
              <Button
                className="mt-3"
                size="sm"
                variant="outline"
                onClick={() => void query.refetch()}
              >
                Coba lagi
              </Button>
            </div>
          ) : null}
          {query.data?.data.length === 0 ? (
            <div className="rounded-xl border bg-card p-6 text-center">
              <Bell
                className="mx-auto h-6 w-6 text-muted-foreground"
                aria-hidden="true"
              />
              <h2 className="mt-3 text-sm font-bold">
                {page > 1
                  ? 'Tidak ada notifikasi di halaman ini'
                  : unreadOnly
                    ? 'Semua notifikasi sudah dibaca'
                    : 'Belum ada notifikasi'}
              </h2>
              <p className="mt-2 text-xs text-muted-foreground">
                {parent
                  ? 'Pengingat kelas, SPP, dan laporan belajar akan tampil di sini.'
                  : 'Pengingat jadwal mengajar akan tampil di sini.'}
              </p>
            </div>
          ) : null}
          <ul
            className="space-y-3"
            aria-label="Daftar notifikasi"
            aria-busy={query.isPending || open.isPending}
          >
            {query.data?.data.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  disabled={open.isPending || read.isPending}
                  onClick={() => {
                    setUnavailable(false)
                    open.mutate(n.id)
                  }}
                  className={`w-full rounded-xl border bg-card p-4 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 ${n.readAt ? '' : 'border-primary/40'}`}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="text-sm font-semibold">{n.title}</span>
                    {!n.readAt ? (
                      <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary-text">
                        Baru<span className="sr-only">, belum dibaca</span>
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-2 block whitespace-pre-line break-words text-xs leading-relaxed text-muted-foreground">
                    {n.body}
                  </span>
                  <time
                    dateTime={n.createdAt}
                    className="mt-3 block text-[10px] text-muted-foreground"
                  >
                    {timestamp.format(new Date(n.createdAt))} WIB
                  </time>
                </button>
              </li>
            ))}
          </ul>
          {query.data && (page > 1 || query.data.meta.totalPages > 1) ? (
            <nav
              aria-label="Halaman notifikasi"
              className="flex items-center justify-between gap-2"
            >
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => changePage(page - 1)}
              >
                Sebelumnya
              </Button>
              <span className="text-xs">Halaman {page}</span>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= query.data.meta.totalPages}
                onClick={() => changePage(page + 1)}
              >
                Berikutnya
              </Button>
            </nav>
          ) : null}
        </div>
      </div>
    </main>
  )
}
