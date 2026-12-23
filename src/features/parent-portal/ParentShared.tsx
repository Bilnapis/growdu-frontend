import type { ReactNode } from 'react'
import { Download } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { TablePagination } from '@/components/ui/table-pagination'
import { usePdfPreview } from '@/hooks/use-pdf-preview'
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

export function ParentPdfPreviewButton({
  path,
  title,
}: {
  path: string
  title: string
}) {
  const preview = usePdfPreview({
    load: () => apiRequest<Blob>(path, { responseType: 'blob' }),
    title,
    errorMessage: parentError,
  })
  return (
    <div className="flex flex-col items-end gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={preview.isPending}
        onClick={preview.open}
        aria-label={
          preview.isPending ? undefined : 'Unduh PDF (pratinjau di tab baru)'
        }
      >
        <Download size={15} aria-hidden="true" />
        {preview.isPending ? 'Menyiapkan PDF...' : 'Unduh PDF'}
      </Button>
      {preview.error ? (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {preview.error}
        </p>
      ) : null}
    </div>
  )
}
