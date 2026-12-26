import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type PaginationProps = {
  page: number
  totalPages: number
  ariaLabel: string
  onPageChange: (page: number) => void
  buttonSize?: 'icon' | 'lg'
  className?: string
}

function getPageItems(page: number, lastPage: number) {
  const visiblePages = new Set([1, page - 1, page, page + 1, lastPage])
  const pages = [...visiblePages]
    .filter((number) => number >= 1 && number <= lastPage)
    .sort((left, right) => left - right)

  return pages.flatMap<number | 'gap'>((number, index) => {
    const previous = pages[index - 1]
    if (previous === undefined || number - previous === 1) return [number]
    return ['gap', number]
  })
}

export function Pagination({
  page,
  totalPages,
  ariaLabel,
  onPageChange,
  buttonSize = 'icon',
  className,
}: PaginationProps) {
  if (totalPages === 0 && page === 1) return null

  const lastPage = Math.max(1, totalPages)
  const items = getPageItems(page, lastPage)
  const buttonClass =
    buttonSize === 'lg' ? 'min-w-11 px-2' : 'h-8 w-auto min-w-8 px-2'

  return (
    <nav
      aria-label={ariaLabel}
      className={cn('flex min-w-0 flex-wrap items-center gap-1.5', className)}
    >
      <span className="sr-only" aria-live="polite">
        Halaman {page} dari {lastPage}
      </span>
      <Button
        type="button"
        variant="outline"
        size={buttonSize}
        className={buttonClass}
        aria-label="Halaman sebelumnya"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </Button>
      {items.map((item, index) =>
        item === 'gap' ? (
          <span
            key={`gap-${index}`}
            className="px-1 text-sm text-muted-foreground"
            aria-hidden="true"
          >
            …
          </span>
        ) : (
          <Button
            key={item}
            type="button"
            variant={item === page ? 'default' : 'outline'}
            size={buttonSize}
            className={cn(
              buttonClass,
              'tabular-nums',
              item === page && 'font-bold',
            )}
            aria-label={`Halaman ${item}`}
            aria-current={item === page ? 'page' : undefined}
            onClick={() => onPageChange(item)}
          >
            {item}
          </Button>
        ),
      )}
      <Button
        type="button"
        variant="outline"
        size={buttonSize}
        className={buttonClass}
        aria-label="Halaman berikutnya"
        disabled={page >= lastPage}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </nav>
  )
}
