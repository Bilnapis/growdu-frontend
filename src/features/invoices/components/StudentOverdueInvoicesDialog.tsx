import { useState } from 'react'
import { ReceiptText } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Dialog,
  DialogBody,
  DialogButton,
  DialogFooter,
} from '@/components/ui/dialog'
import { TableEmptyState } from '@/components/ui/table-empty-state'
import { TablePagination } from '@/components/ui/table-pagination'
import { TableSkeletonRows } from '@/components/ui/table-skeleton-rows'
import { useInvoices } from '../hooks/use-invoices'
import { dateLabel, periodLabel, rupiah } from '../invoice-format'
import { InvoiceError, InvoiceStatusBadge } from './InvoiceShared'

const columns = ['No. Invoice', 'Periode', 'Jatuh Tempo', 'Status', 'Nominal']

export function StudentOverdueInvoicesDialog({
  studentId,
  studentName,
  currentInvoiceId,
  onDismiss,
}: {
  studentId: string
  studentName: string
  currentInvoiceId: string
  onDismiss: () => void
}) {
  const [page, setPage] = useState(1)
  const query = useInvoices({ studentId, status: 'overdue', page, limit: 10 })
  const data = query.data

  return (
    <Dialog
      title="Tunggakan SPP Siswa"
      description={studentName}
      onDismiss={onDismiss}
    >
      <DialogBody>
        {query.isError ? (
          <InvoiceError
            error={query.error}
            retrySize="lg"
            retry={() => void query.refetch()}
          />
        ) : data?.meta.total === 0 ? (
          <TableEmptyState
            icon={ReceiptText}
            title="Tidak ada tunggakan SPP"
            description="Tidak ada tagihan lewat jatuh tempo yang belum lunas."
          />
        ) : data && data.data.length === 0 ? (
          <div className="space-y-3 text-sm">
            <p>Daftar tunggakan sudah berubah.</p>
            <DialogButton variant="outline" onClick={() => setPage(1)}>
              Kembali ke halaman pertama
            </DialogButton>
          </div>
        ) : (
          <>
            {data ? (
              <p className="text-sm font-semibold">
                {data.meta.total} tagihan tertunggak
              </p>
            ) : null}
            <div
              className="overflow-x-auto rounded-md border focus-visible:ring-2 focus-visible:ring-ring"
              role="region"
              aria-label="Tabel tunggakan SPP siswa"
              tabIndex={0}
            >
              <table className="w-full min-w-[540px] border-collapse text-left text-[13px]">
                <caption className="sr-only">
                  Daftar tunggakan SPP siswa
                </caption>
                <thead className="bg-muted text-muted-foreground">
                  <tr>
                    {columns.map((column) => (
                      <th
                        key={column}
                        scope="col"
                        className="px-3 py-3 last:text-right"
                      >
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y" aria-busy={query.isPending}>
                  {query.isPending ? (
                    <TableSkeletonRows
                      columns={columns.length}
                      rows={3}
                      label="Memuat tunggakan SPP…"
                    />
                  ) : null}
                  {data?.data.map((invoice) => (
                    <tr key={invoice.id}>
                      <th
                        scope="row"
                        className="px-3 py-3 text-left font-semibold"
                      >
                        {invoice.id === currentInvoiceId ? (
                          <>
                            {invoice.number}
                            <span className="block text-xs font-normal text-muted-foreground">
                              Invoice ini
                            </span>
                          </>
                        ) : (
                          <Link
                            className="text-primary-text hover:underline focus-visible:underline"
                            to={`/invoices/${invoice.id}`}
                          >
                            {invoice.number}
                          </Link>
                        )}
                      </th>
                      <td className="px-3 py-3">
                        {periodLabel(invoice.period)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        {dateLabel(invoice.dueDate)}
                      </td>
                      <td className="px-3 py-3">
                        <InvoiceStatusBadge status={invoice.paymentStatus} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-semibold">
                        {rupiah(invoice.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data && data.meta.totalPages > 1 ? (
              <TablePagination
                buttonSize="lg"
                meta={data.meta}
                itemLabel="tagihan"
                ariaLabel="Halaman tunggakan SPP"
                onPageChange={setPage}
              />
            ) : null}
          </>
        )}
      </DialogBody>
      <DialogFooter>
        <DialogButton variant="outline" onClick={onDismiss}>
          Tutup
        </DialogButton>
      </DialogFooter>
    </Dialog>
  )
}
