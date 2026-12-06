import type { ReactNode } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { TablePagination } from '@/components/ui/table-pagination'
import { apiRequest } from '@/services/api-client'
import { parentError } from './parent-format'
import type { Page } from './api'

export function ParentPanel({
  children,
  title,
}: {
  children: ReactNode
  title?: string
}) {
  return (
    <section className="rounded-xl border bg-card p-4 shadow-sm">
      {title ? <h2 className="mb-3 text-base font-bold">{title}</h2> : null}
      {children}
    </section>
  )
}

export function ParentQueryState({
  pending,
  error,
  retry,
  empty,
  children,
}: {
  pending: boolean
  error: unknown
  retry: () => void
  empty?: boolean
  children: ReactNode
}) {
  if (pending)
    return (
      <p
        className="rounded-xl border bg-card p-5 text-sm text-muted-foreground"
        role="status"
      >
        Memuat data…
      </p>
    )
  if (error)
    return (
      <div className="rounded-xl border bg-card p-4" role="alert">
        <p className="mb-3 text-sm">{parentError(error)}</p>
        <Button variant="outline" onClick={retry}>
          Coba lagi
        </Button>
      </div>
    )
  if (empty)
    return (
      <p className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
        Belum ada data yang sesuai filter.
      </p>
    )
  return <>{children}</>
}

export function ParentPagination({
  page,
}: {
  page: Page<unknown> | undefined
}) {
  const [, setParams] = useSearchParams()
  if (!page?.data.length) return null
  return (
    <TablePagination
      meta={page.meta}
      itemLabel="data"
      ariaLabel="Halaman data orang tua"
      onPageChange={(value) =>
        setParams((old) => {
          const next = new URLSearchParams(old)
          next.set('page', String(value))
          return next
        })
      }
    />
  )
}

export function ParentDownload({
  path,
  filename,
  children = 'Unduh PDF',
}: {
  path: string
  filename: string
  children?: ReactNode
}) {
  const download = useMutation({
    mutationFn: async () => {
      const blob = await apiRequest<Blob>(path, { responseType: 'blob' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = filename
      anchor.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    },
  })
  return (
    <div>
      <Button
        variant="outline"
        disabled={download.isPending}
        onClick={() => download.mutate()}
      >
        {download.isPending ? 'Menyiapkan…' : children}
      </Button>
      {download.error ? (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {parentError(download.error)}
        </p>
      ) : null}
    </div>
  )
}
