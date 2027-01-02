import { TablePagination } from '@/components/ui/table-pagination'
import { Button } from '@/components/ui/button'
import type { UseQueryResult } from '@tanstack/react-query'
import type { SubmissionPage } from '../api/payment-submissions-api'
import { InvoiceError } from './InvoiceShared'
import { PaymentSubmissionProof } from './PaymentSubmissionProof'
import type { InvoiceDetail } from '../api/invoices-api'

export function InvoiceSubmissionPanel({
  query,
  onPageChange,
  invoice,
}: {
  query: UseQueryResult<SubmissionPage, Error>
  onPageChange: (page: number) => void
  invoice: InvoiceDetail
}) {
  const payment = invoice.payments.find(
    (item) => !item.reversedAt && item.proofName,
  )
  const history = (
    <InvoiceSubmissionHistory query={query} onPageChange={onPageChange} />
  )
  return (
    <section
      id="invoice-verification"
      aria-labelledby="invoice-verification-title"
      className="mt-5 min-w-0 scroll-mt-6 border-t pt-4"
    >
      <h3 id="invoice-verification-title" className="text-sm font-semibold">
        Bukti Pembayaran
      </h3>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">
        Cocokkan bukti dengan dana masuk sebelum menyetujui pelunasan.
      </p>
      {payment?.proofName ? (
        <PaymentSubmissionProof
          path={`/invoices/${invoice.id}/payments/${payment.id}/proof`}
          filename={payment.proofName}
          presentation="file"
        />
      ) : (
        history
      )}
    </section>
  )
}

function InvoiceSubmissionHistory({
  query,
  onPageChange,
}: {
  query: UseQueryResult<SubmissionPage, Error>
  onPageChange: (page: number) => void
}) {
  return (
    <>
      {query.isPending ? (
        <p role="status" className="text-sm text-muted-foreground">
          Memuat bukti pembayaran…
        </p>
      ) : query.isError ? (
        <InvoiceError error={query.error} retry={() => void query.refetch()} />
      ) : query.data.data.length === 0 ? (
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>Belum ada bukti pembayaran pada halaman ini.</p>
          {query.data.meta.page > 1 ? (
            <Button variant="outline" size="sm" onClick={() => onPageChange(1)}>
              Kembali ke bukti terbaru
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <ul className="space-y-5">
            {query.data.data.map((submission) => (
              <li
                key={submission.id}
                className="space-y-3 border-b pb-5 last:border-0 last:pb-0"
              >
                {submission.bankAccount ? (
                  <p className="break-words text-sm">
                    {submission.bankAccount.bankName} ·{' '}
                    {submission.bankAccount.accountNumber}
                  </p>
                ) : null}
                {submission.note ? (
                  <p className="whitespace-pre-wrap break-words text-sm">
                    {submission.note}
                  </p>
                ) : null}
                {submission.reason ? (
                  <p className="whitespace-pre-wrap break-words text-sm">
                    <strong>
                      {submission.status === 'rejected'
                        ? 'Alasan penolakan: '
                        : 'Catatan: '}
                    </strong>
                    {submission.reason}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <PaymentSubmissionProof
                    path={`/invoices/${submission.invoiceId}/payment-submissions/${submission.id}/proof`}
                    filename={submission.proofName}
                    presentation="file"
                  />
                </div>
              </li>
            ))}
          </ul>
          {query.data.meta.totalPages > 1 ? (
            <TablePagination
              meta={query.data.meta}
              itemLabel="pengajuan"
              ariaLabel="Riwayat bukti pembayaran invoice"
              onPageChange={onPageChange}
            />
          ) : null}
        </>
      )}
    </>
  )
}
