import { useId, useState, type ReactNode } from 'react'

import { TablePagination } from '@/components/ui/table-pagination'
import type { WorkbookImportPreview } from './use-workbook-import'

const pageSize = 5

export function WorkbookPreview<Row>({
  preview,
  recordLabel,
  children,
}: {
  preview: WorkbookImportPreview<Row>
  recordLabel: string
  children: (rows: Row[], headingId: string) => ReactNode
}) {
  const headingId = useId()
  const [page, setPage] = useState(1)
  const rows = preview.rows ?? preview.sample
  if (!rows.length) return null

  const totalPages = Math.ceil(rows.length / pageSize)
  const firstIndex = (page - 1) * pageSize

  return (
    <div className="overflow-hidden rounded-md border border-border text-sm">
      <h3 id={headingId} className="bg-muted px-3 py-2 font-semibold">
        Pratinjau baris data | {preview.totalCount} baris diperiksa ·{' '}
        {preview.validCount} valid · {preview.invalidCount} perlu diperbaiki
      </h3>
      {children(rows.slice(firstIndex, firstIndex + pageSize), headingId)}
      {totalPages > 1 ? (
        <div className="border-t border-border">
          <TablePagination
            meta={{ page, limit: pageSize, total: rows.length, totalPages }}
            itemLabel="baris valid"
            ariaLabel={`Halaman pratinjau ${recordLabel}`}
            buttonSize="lg"
            onPageChange={setPage}
          />
        </div>
      ) : null}
    </div>
  )
}
