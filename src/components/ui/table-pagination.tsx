import { Pagination } from '@/components/ui/pagination'

type TablePaginationProps = {
  meta: { page: number; limit: number; total: number; totalPages: number }
  itemLabel: string
  ariaLabel: string
  onPageChange: (page: number) => void
  buttonSize?: 'icon' | 'lg'
}

export function TablePagination({
  meta,
  itemLabel,
  ariaLabel,
  onPageChange,
  buttonSize = 'icon',
}: TablePaginationProps) {
  const firstItem = (meta.page - 1) * meta.limit + 1
  const lastItem = Math.min(meta.page * meta.limit, meta.total)
  const itemRange = firstItem <= lastItem ? `${firstItem}-${lastItem}` : '0'

  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 px-3 py-4 text-xs text-muted-foreground">
      <span>
        Menampilkan {itemRange} dari {meta.total} {itemLabel}
      </span>
      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        ariaLabel={ariaLabel}
        onPageChange={onPageChange}
        buttonSize={buttonSize}
      />
    </footer>
  )
}
