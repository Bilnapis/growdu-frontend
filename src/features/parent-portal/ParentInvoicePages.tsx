import { parentError } from './parent-format'
import { useParentFilters } from './use-parent-filters'
import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  billingToday,
  dateLabel,
  periodLabel,
  rupiah,
  timeLabel,
} from '@/features/invoices/invoice-format'
import {
  InvoiceChargeTable,
  InvoiceStatusBadge,
} from '@/features/invoices/components/InvoiceShared'
import { PaymentSubmissionProof } from '@/features/invoices/components/PaymentSubmissionProof'
import { ApiError, apiRequest } from '@/services/api-client'
import {
  useParentResource,
  type Page,
  type ParentInvoice,
  type ParentInvoiceDetail,
} from './api'
import {
  submissionLabels,
  type PaymentSubmission,
} from '@/features/invoices/api/payment-submissions-api'
import {
  ParentDownload,
  ParentPagination,
  ParentPanel,
  ParentQueryState,
} from './ParentShared'
import '@/features/invoices/invoices.css'

export function ParentInvoicesPage() {
  const { params, page } = useParentFilters()
  const query = useParentResource<Page<ParentInvoice>>('invoices', {
    page,
    limit: 20,
    studentId: params.get('studentId') ?? '',
    period: params.get('period') ?? '',
    status: params.get('status') ?? '',
  })
  return (
    <>
      <ParentQueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
        empty={query.data?.data.length === 0}
      >
        <div className="space-y-3">
          {query.data?.data.map((i) => (
            <ParentPanel key={i.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-primary-text">
                  {i.studentName}
                </p>
                <InvoiceStatusBadge status={i.status} />
              </div>
              <Link
                to={`/parent/invoices/${i.id}`}
                className="mt-2 block text-base font-bold hover:underline"
              >
                {i.number}
              </Link>
              <p className="mt-1 text-sm text-muted-foreground">
                {periodLabel(i.period)} · Jatuh tempo {dateLabel(i.dueDate)}
              </p>
              <p className="mt-3 text-lg font-bold">{rupiah(i.total)}</p>
              {i.submissionStatus ? (
                <p className="mt-2 text-xs font-semibold">
                  Bukti pembayaran: {submissionLabels[i.submissionStatus]}
                </p>
              ) : null}
            </ParentPanel>
          ))}
        </div>
        <ParentPagination page={query.data} />
      </ParentQueryState>
    </>
  )
}

function jakartaDateTime() {
  return `${billingToday()}T${new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date())}`
}

function PaymentSubmissionForm({ invoice }: { invoice: ParentInvoiceDetail }) {
  const [requestId, setRequestId] = useState(() => crypto.randomUUID())
  const [validation, setValidation] = useState<string | null>(null)
  const client = useQueryClient()
  const mutation = useMutation({
    mutationFn: (body: FormData) =>
      apiRequest<PaymentSubmission>(
        `/parents/me/invoices/${invoice.id}/payment-submissions`,
        { method: 'POST', body },
      ),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['parent-portal'] })
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409)
        void client.invalidateQueries({ queryKey: ['parent-portal'] })
    },
  })
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mutation.isPending) return
    const form = new FormData(event.currentTarget)
    const file = form.get('file')
    const rawDate = form.get('paidAt')
    if (
      !(file instanceof File) ||
      !file.size ||
      file.size > 5 * 1024 * 1024 ||
      !['image/png', 'image/jpeg'].includes(file.type)
    ) {
      setValidation('Pilih bukti JPG atau PNG maksimal 5 MB.')
      return
    }
    const paidAt =
      typeof rawDate === 'string'
        ? new Date(`${rawDate}:00+07:00`)
        : new Date('invalid')
    if (!Number.isFinite(paidAt.getTime()) || paidAt.getTime() > Date.now()) {
      setValidation('Tanggal transfer tidak valid atau berada di masa depan.')
      return
    }
    setValidation(null)
    form.set('paidAt', paidAt.toISOString())
    form.set('requestId', requestId)
    form.set('version', String(invoice.version))
    mutation.mutate(form)
  }
  return (
    <ParentPanel title="Kirim bukti pembayaran">
      <p className="mb-4 text-sm text-muted-foreground">
        Transfer penuh sebesar{' '}
        <strong className="text-foreground">{rupiah(invoice.total)}</strong> ke
        rekening di atas. Invoice menjadi lunas setelah admin menyetujui bukti.
      </p>
      <form
        onSubmit={submit}
        onChange={() => {
          setRequestId(crypto.randomUUID())
          mutation.reset()
          setValidation(null)
        }}
      >
        <fieldset disabled={mutation.isPending} className="space-y-4">
          <label className="block text-sm font-semibold">
            Tanggal dan jam transfer (WIB)
            <Input
              className="mt-1"
              type="datetime-local"
              name="paidAt"
              required
              defaultValue={jakartaDateTime()}
              min={`${invoice.issuedDate}T00:00`}
              max={jakartaDateTime()}
            />
          </label>
          <label className="block text-sm font-semibold">
            Nomor referensi (opsional)
            <Input className="mt-1" name="reference" maxLength={100} />
          </label>
          <label className="block text-sm font-semibold">
            Catatan (opsional)
            <Input className="mt-1" name="note" maxLength={1000} />
          </label>
          <label className="block text-sm font-semibold">
            Bukti transfer
            <Input
              className="mt-1"
              type="file"
              name="file"
              accept="image/png,image/jpeg"
              required
              aria-describedby="proof-help"
            />
          </label>
          <p id="proof-help" className="text-xs text-muted-foreground">
            JPG atau PNG, maksimal 5 MB.
          </p>
          {validation || mutation.error ? (
            <p role="alert" className="text-sm text-destructive">
              {validation || parentError(mutation.error)}
            </p>
          ) : null}
          <Button
            type="submit"
            className="w-full"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Mengirim bukti…' : 'Kirim bukti pembayaran'}
          </Button>
        </fieldset>
      </form>
    </ParentPanel>
  )
}

export function ParentInvoiceDetailPage() {
  const { id = '' } = useParams()
  const { page } = useParentFilters()
  const query = useParentResource<ParentInvoiceDetail>(
    `invoices/${encodeURIComponent(id)}`,
    {},
    Boolean(id),
  )
  const history = useParentResource<Page<PaymentSubmission>>(
    `invoices/${encodeURIComponent(id)}/payment-submissions`,
    { page, limit: 10 },
    Boolean(query.data),
  )
  const invoice = query.data
  return (
    <>
      <ParentQueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      >
        {invoice ? (
          <>
            <ParentPanel>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold">{invoice.number}</h2>
                <InvoiceStatusBadge status={invoice.status} />
              </div>
              <p className="mt-2 font-semibold text-primary-text">
                {invoice.studentName} · {invoice.studentCode}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {periodLabel(invoice.period)} · Jatuh tempo{' '}
                {dateLabel(invoice.dueDate)}
              </p>
              <div className="invoices mt-4">
                <InvoiceChargeTable invoice={invoice} />
              </div>
              <div className="mt-4">
                <ParentDownload
                  path={`/parents/me/invoices/${id}/pdf`}
                  filename={`${invoice.number}.pdf`}
                />
              </div>
            </ParentPanel>
            {invoice.billingBlocked ? (
              <p
                role="status"
                className="rounded-xl border border-destructive/30 bg-card p-4 text-sm"
              >
                Anak nonaktif karena tunggakan SPP. Seluruh tunggakan yang
                melewati tenggang perlu dilunasi agar blokir SPP dapat dibuka.
                Bukti yang masih diverifikasi belum menghapus tunggakan.
              </p>
            ) : null}
            {invoice.status !== 'paid' ? (
              <ParentPanel title="Rekening tujuan">
                {invoice.bankAccount ? (
                  <div className="space-y-1 text-sm">
                    <p>
                      {invoice.bankAccount.bankName}{' '}
                      {invoice.bankAccount.branch}
                    </p>
                    <p className="text-lg font-bold">
                      {invoice.bankAccount.accountNumber}
                    </p>
                    <p>a.n. {invoice.bankAccount.accountHolder}</p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Rekening tujuan belum tersedia pada invoice ini. Hubungi
                    admin bimbel untuk pembayaran.
                  </p>
                )}
              </ParentPanel>
            ) : null}
            {invoice.status !== 'paid' &&
            invoice.submissionStatus === 'pending' ? (
              <p
                role="status"
                className="rounded-xl border bg-card p-4 text-sm font-semibold"
              >
                Bukti pembayaran sedang diverifikasi admin.
              </p>
            ) : null}
            {invoice.status !== 'paid' &&
            invoice.submissionStatus !== 'pending' &&
            invoice.bankAccount ? (
              <PaymentSubmissionForm
                key={`${id}-${invoice.version}-${invoice.submissionStatus}`}
                invoice={invoice}
              />
            ) : null}
            {invoice.payments.length ? (
              <ParentPanel title="Riwayat pembayaran">
                <ul className="space-y-3">
                  {invoice.payments.map((p) => (
                    <li key={p.id} className="text-sm">
                      <strong>
                        {rupiah(p.amount)} ·{' '}
                        {p.reversedAt ? 'Pencatatan dibatalkan' : 'Lunas'}
                      </strong>
                      <p className="mt-1 text-muted-foreground">
                        {timeLabel(p.paidAt)} ·{' '}
                        {p.method === 'cash' ? 'Tunai' : 'Transfer bank'}
                      </p>
                    </li>
                  ))}
                </ul>
              </ParentPanel>
            ) : null}
            <ParentPanel title="Riwayat pengajuan bukti">
              <ParentQueryState
                pending={history.isPending}
                error={history.error}
                retry={() => void history.refetch()}
                empty={history.data?.data.length === 0}
              >
                <ul className="space-y-4">
                  {history.data?.data.map((s) => (
                    <li
                      key={s.id}
                      className="space-y-2 border-b pb-4 last:border-0"
                    >
                      <p className="text-sm font-bold">
                        {submissionLabels[s.status]}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Dikirim {timeLabel(s.createdAt)} · {rupiah(s.amount)}
                      </p>
                      {s.reason ? <p className="text-sm">{s.reason}</p> : null}
                      <PaymentSubmissionProof
                        path={`/parents/me/invoices/${id}/payment-submissions/${s.id}/proof`}
                        filename={s.proofName}
                      />
                    </li>
                  ))}
                </ul>
                <ParentPagination page={history.data} />
              </ParentQueryState>
            </ParentPanel>
          </>
        ) : null}
      </ParentQueryState>
    </>
  )
}
