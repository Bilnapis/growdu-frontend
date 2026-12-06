import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Dialog, DialogBody } from '@/components/ui/dialog'
import { TablePagination } from '@/components/ui/table-pagination'
import { getStoredAuthUser } from '@/lib/auth-session'
import { getStoredSelectedTenantId } from '@/lib/tenant-session'
import { apiRequest } from '@/services/api-client'
import {
  reviewSubmission,
  submissionLabels,
  type PaymentSubmission,
  type SubmissionPage,
} from '../api/payment-submissions-api'
import { useInvoiceAccess, useInvoiceMutation } from '../hooks/use-invoices'
import { invoiceError, rupiah, timeLabel } from '../invoice-format'
import { InvoiceError, InvoiceLoading } from './InvoiceShared'
import { PaymentSubmissionProof } from './PaymentSubmissionProof'

export function PaymentSubmissionQueue() {
  const [params, setParams] = useSearchParams()
  const user = getStoredAuthUser()
  const tenantId =
    user?.role === 'owner' ? getStoredSelectedTenantId(user.id) : user?.tenantId
  const access = useInvoiceAccess()
  const [selected, setSelected] = useState<{
    submission: PaymentSubmission
    decision: 'approvals' | 'rejections'
  } | null>(null)
  const [reason, setReason] = useState('')
  const status = params.get('status') ?? 'pending'
  const rawPage = Number(params.get('page') ?? 1)
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1
  const query = useQuery({
    queryKey: [
      'invoices',
      tenantId,
      user?.id,
      'payment-submissions',
      { page, status },
    ],
    queryFn: ({ signal }) =>
      apiRequest<SubmissionPage>(
        `/invoices/payment-submissions?page=${page}&limit=20${status ? `&status=${encodeURIComponent(status)}` : ''}`,
        { signal },
      ),
    enabled: access,
    refetchOnWindowFocus: true,
  })
  const review = useInvoiceMutation(
    ({
      submission,
      decision,
      reason,
    }: {
      submission: PaymentSubmission
      decision: 'approvals' | 'rejections'
      reason?: string
    }) =>
      reviewSubmission(submission.invoiceId, submission.id, decision, reason),
  )
  function filter(name: string, value: string) {
    setParams((old) => {
      const next = new URLSearchParams(old)
      if (name !== 'page') next.delete('page')
      next.set(name, value)
      return next
    })
  }
  if (!access)
    return <p role="alert">Anda tidak memiliki akses ke menu invoice.</p>
  return (
    <section aria-labelledby="verification-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id="verification-title" className="text-2xl font-bold">
            Verifikasi pembayaran SPP
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Cocokkan bukti dengan mutasi rekening sebelum menyetujui pelunasan
            penuh.
          </p>
        </div>
        <label className="text-xs font-semibold">
          Status pengajuan
          <Select
            className="mt-1"
            value={status}
            onChange={(e) => filter('status', e.target.value)}
          >
            <option value="">Semua status</option>
            {Object.entries(submissionLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </label>
      </div>
      {query.isPending ? (
        <InvoiceLoading />
      ) : query.isError ? (
        <InvoiceError error={query.error} retry={() => void query.refetch()} />
      ) : query.data?.data.length === 0 ? (
        <div className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
          <p>Tidak ada pengajuan yang sesuai filter.</p>
          {page > 1 ? (
            <Button
              className="mt-3"
              variant="outline"
              onClick={() => filter('page', '1')}
            >
              Kembali ke halaman pertama
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {query.data?.data.map((s) => (
            <article
              key={s.id}
              className="space-y-3 rounded-xl border bg-card p-5"
            >
              <div className="flex flex-wrap justify-between gap-2">
                <Link
                  className="font-bold text-primary-text hover:underline"
                  to={`/invoices/${s.invoiceId}`}
                >
                  {s.invoiceNumber}
                </Link>
                <span className="text-xs font-semibold">
                  {submissionLabels[s.status]}
                </span>
              </div>
              <p className="text-sm font-semibold">
                {s.studentName} · {rupiah(s.amount)}
              </p>
              <dl className="space-y-1 text-sm">
                <div>
                  <dt className="inline text-muted-foreground">Transfer: </dt>
                  <dd className="inline">{timeLabel(s.paidAt)}</dd>
                </div>
                <div>
                  <dt className="inline text-muted-foreground">Dikirim: </dt>
                  <dd className="inline">{timeLabel(s.createdAt)}</dd>
                </div>
                {s.reference ? (
                  <div>
                    <dt className="inline text-muted-foreground">
                      Referensi:{' '}
                    </dt>
                    <dd className="inline break-words">{s.reference}</dd>
                  </div>
                ) : null}
              </dl>
              {s.note ? (
                <p className="whitespace-pre-wrap break-words text-sm">
                  {s.note}
                </p>
              ) : null}
              {s.reason ? (
                <p className="break-words text-sm">{s.reason}</p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <PaymentSubmissionProof
                  path={`/invoices/${s.invoiceId}/payment-submissions/${s.id}/proof`}
                  filename={s.proofName}
                />
                {s.status === 'pending' ? (
                  <>
                    <Button
                      size="sm"
                      onClick={() => {
                        review.reset()
                        setReason('')
                        setSelected({ submission: s, decision: 'approvals' })
                      }}
                    >
                      Setujui
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        review.reset()
                        setReason('')
                        setSelected({ submission: s, decision: 'rejections' })
                      }}
                    >
                      Tolak
                    </Button>
                  </>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
      {query.data?.data.length ? (
        <TablePagination
          meta={query.data.meta}
          itemLabel="pengajuan"
          ariaLabel="Halaman verifikasi pembayaran"
          onPageChange={(value) => filter('page', String(value))}
        />
      ) : null}
      {selected ? (
        <Dialog
          title={
            selected.decision === 'approvals'
              ? 'Setujui pelunasan?'
              : 'Tolak bukti pembayaran?'
          }
          description={`${selected.submission.studentName} · ${selected.submission.invoiceNumber} · ${rupiah(selected.submission.amount)}`}
          isPending={review.isPending}
          onDismiss={() => setSelected(null)}
          size="small"
        >
          <DialogBody>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                if (review.isPending) return
                review.mutate(
                  {
                    ...selected,
                    ...(selected.decision === 'rejections'
                      ? { reason: reason.trim() }
                      : {}),
                  },
                  {
                    onSuccess: () => {
                      filter('page', '1')
                      setSelected(null)
                    },
                    onError: () => {
                      void query.refetch()
                    },
                  },
                )
              }}
            >
              {selected.decision === 'approvals' ? (
                <p className="text-sm">
                  Pastikan dana sebesar total invoice sudah masuk ke rekening
                  bimbel. Persetujuan akan mencatat pelunasan dan memperbarui
                  status tunggakan anak.
                </p>
              ) : (
                <label className="block text-sm font-semibold">
                  Alasan penolakan
                  <Input
                    className="mt-2"
                    value={reason}
                    minLength={3}
                    maxLength={1000}
                    required
                    disabled={review.isPending}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </label>
              )}
              {review.error ? (
                <p role="alert" className="text-sm text-destructive">
                  {invoiceError(review.error)}
                </p>
              ) : null}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={review.isPending}
                  onClick={() => setSelected(null)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={
                    review.isPending ||
                    (selected.decision === 'rejections' &&
                      reason.trim().length < 3)
                  }
                >
                  {review.isPending
                    ? 'Memproses…'
                    : selected.decision === 'approvals'
                      ? 'Setujui pelunasan'
                      : 'Tolak bukti'}
                </Button>
              </div>
            </form>
          </DialogBody>
        </Dialog>
      ) : null}
    </section>
  )
}
