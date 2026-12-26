import { Button } from '@/components/ui/button'
import type { EntityStatus } from '@/features/students/api/students-api'
import { cn } from '@/lib/utils'
import { ApiError } from '@/services/api-client'

export function ParentStatusBadge({ status }: { status: EntityStatus }) {
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold',
        status === 'active'
          ? 'bg-[var(--color-success-bg)] text-[var(--color-success)]'
          : 'bg-muted text-muted-foreground',
      )}
    >
      {status === 'active' ? 'Aktif' : 'Nonaktif'}
    </span>
  )
}

export function ParentLoadError({
  error,
  message,
  onRetry,
}: {
  error: unknown
  message: string
  onRetry: () => void
}) {
  const status = error instanceof ApiError ? error.status : undefined
  const forbidden = status === 401 || status === 403
  const missing = status === 404

  return (
    <div
      role="alert"
      className="mt-3 flex flex-wrap items-center gap-3 rounded-md border bg-card p-4 text-sm"
    >
      <p>
        {forbidden
          ? 'Anda tidak memiliki izin untuk melihat data ini.'
          : missing
            ? 'Data orang tua tidak ditemukan.'
            : message}
      </p>
      {forbidden || missing ? null : (
        <Button type="button" size="sm" variant="outline" onClick={onRetry}>
          Coba lagi
        </Button>
      )}
    </div>
  )
}
