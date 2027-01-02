import { parentError } from './parent-format'
import { useParentFilters } from './use-parent-filters'
import { useEffect, useId, useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, Copy, InfoIcon } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  DetailCard,
  DetailField,
  DetailSection,
} from '@/components/ui/detail-card'
import { Dialog, DialogBody } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { PdfPreviewButton } from '@/components/ui/pdf-preview-button'
import {
  dateLabel,
  periodLabel,
  rupiah,
  timeLabel,
} from '@/features/invoices/invoice-format'
import {
  InvoiceChargeTable,
  InvoiceStatusBadge,
} from '@/features/invoices/components/InvoiceShared'
import {
  InvoiceBankAccountList,
  InvoiceBankAccountSelect,
} from '@/features/invoices/components/InvoiceBankAccounts'
import type { BankAccount } from '@/features/invoices/api/invoices-api'
import { PaymentSubmissionProof } from '@/features/invoices/components/PaymentSubmissionProof'
import { InvoiceSummaryCard } from '@/features/invoices/components/InvoiceSummaryCard'
import { ApiError, apiRequest } from '@/services/api-client'
import {
  useParentResource,
  type Page,
  type ParentInvoice,
  type ParentInvoiceDetail,
} from './api'
import type { PaymentSubmission } from '@/features/invoices/api/payment-submissions-api'
import { ParentPagination, ParentPanel, ParentQueryState } from './ParentShared'
import '@/features/invoices/invoices.css'

export function ParentInvoicesPage() {
  const { params, page } = useParentFilters()
  const query = useParentResource<Page<ParentInvoice>>('invoices', {
    page,
    limit: 20,
    studentId: params.get('studentId') ?? '',
    period: params.get('period') ?? '',
    status: params.get('status') ?? '',
    paymentStatus: params.get('paymentStatus') ?? '',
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
          {query.data?.data.map((invoice) => (
            <InvoiceSummaryCard
              key={invoice.id}
              invoice={invoice}
              detailPath={`/parent/invoices/${invoice.id}`}
            />
          ))}
        </div>
        <ParentPagination page={query.data} />
      </ParentQueryState>
    </>
  )
}

function isValidPaymentProof(file: unknown): file is File {
  return (
    file instanceof File &&
    file.size > 0 &&
    file.size <= 5 * 1024 * 1024 &&
    ['image/png', 'image/jpeg'].includes(file.type)
  )
}

function PaymentSubmissionDialog({
  invoice,
  onDismiss,
}: {
  invoice: ParentInvoiceDetail
  onDismiss: () => void
}) {
  const formId = useId()
  const [requestId, setRequestId] = useState(() => crypto.randomUUID())
  const [validation, setValidation] = useState<string | null>(null)
  const [accountKey, setAccountKey] = useState('')
  const accounts = invoice.bankAccounts
  const account =
    accounts.length === 1
      ? accounts[0]
      : accounts.find((option) => option.bankAccountKey === accountKey)
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(
    null,
  )
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview.url)
    }
  }, [preview])
  const client = useQueryClient()
  const mutation = useMutation({
    mutationFn: (body: FormData) =>
      apiRequest<PaymentSubmission>(
        `/parents/me/invoices/${invoice.id}/payment-submissions`,
        { method: 'POST', body },
      ),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['parent-portal'] })
      onDismiss()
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
    if (!account) {
      setValidation('Pilih rekening tujuan transfer.')
      return
    }
    if (!isValidPaymentProof(file)) {
      setValidation('Pilih bukti JPG atau PNG maksimal 5 MB.')
      return
    }
    setValidation(null)
    form.set('requestId', requestId)
    form.set('version', String(invoice.version))
    form.set('bankAccountKey', account.bankAccountKey)
    mutation.mutate(form)
  }
  return (
    <Dialog
      title="Pembayaran SPP"
      size="small"
      isPending={mutation.isPending}
      onDismiss={onDismiss}
    >
      <DialogBody>
        <ParentPanel title="Rekening Bimbel">
          {accounts.length > 1 ? (
            <InvoiceBankAccountSelect
              accounts={accounts}
              value={account?.bankAccountKey ?? ''}
              form={formId}
              disabled={mutation.isPending}
              onChange={(key) => {
                setAccountKey(key)
                setRequestId(crypto.randomUUID())
                setValidation(null)
                mutation.reset()
              }}
            />
          ) : null}
          {account ? (
            <ParentTransferAccount
              key={account.bankAccountKey}
              account={account}
            />
          ) : null}
        </ParentPanel>
        <ParentPanel title="Kirim bukti pembayaran">
          <p className="mb-4 text-sm text-muted-foreground">
            Transfer dengan nominal{' '}
            <strong className="text-foreground">{rupiah(invoice.total)}</strong>{' '}
            ke rekening bimbel. Selanjutnya bukti transfer akan segera
            diverifikasi oleh Admin.
          </p>
          <form id={formId} onSubmit={submit}>
            <fieldset disabled={mutation.isPending} className="space-y-4">
              <label className="block text-sm font-semibold">
                Bukti transfer
                <Input
                  className="mt-1"
                  type="file"
                  name="file"
                  accept="image/png,image/jpeg"
                  required
                  aria-describedby="proof-help"
                  onChange={(event) => {
                    setRequestId(crypto.randomUUID())
                    mutation.reset()
                    setValidation(null)
                    setPreview(null)
                    const file = event.currentTarget.files?.[0]
                    if (!file) return
                    if (!isValidPaymentProof(file)) {
                      setValidation('Pilih bukti JPG atau PNG maksimal 5 MB.')
                      return
                    }
                    setPreview({
                      url: URL.createObjectURL(file),
                      name: file.name,
                    })
                  }}
                />
              </label>
              {preview ? (
                <figure className="space-y-2">
                  <img
                    src={preview.url}
                    alt="Preview bukti transfer yang dipilih"
                    className="max-h-64 w-full rounded-lg border bg-muted object-contain"
                    onError={() => {
                      setPreview(null)
                      setValidation(
                        'Preview tidak dapat ditampilkan. Pilih gambar JPG atau PNG lain.',
                      )
                    }}
                  />
                  <figcaption className="break-words text-xs text-muted-foreground">
                    {preview.name}
                  </figcaption>
                </figure>
              ) : null}
              <p id="proof-help" className="text-xs text-muted-foreground">
                JPG atau PNG, maksimal 5 MB.
              </p>
              {validation || mutation.error ? (
                <p role="alert" className="text-sm text-destructive">
                  {validation || parentError(mutation.error)}
                </p>
              ) : null}
            </fieldset>
          </form>
        </ParentPanel>
        <Button
          size="lg"
          type="submit"
          form={formId}
          className="w-full"
          disabled={mutation.isPending}
        >
          {mutation.isPending ? 'Menyimpan…' : 'Simpan'}
        </Button>
      </DialogBody>
    </Dialog>
  )
}

function ParentTransferAccount({ account }: { account: BankAccount }) {
  const [copyStatus, setCopyStatus] = useState<
    'idle' | 'copying' | 'copied' | 'error'
  >('idle')
  async function copyAccountNumber() {
    const accountNumber = account.accountNumber
    if (!accountNumber || copyStatus === 'copying') return
    setCopyStatus('copying')
    try {
      await navigator.clipboard.writeText(accountNumber)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    }
  }
  return (
    <div className="space-y-1 break-words text-sm">
      <p>
        {account.bankName} · a.n. {account.accountHolder}
      </p>
      <div className="flex items-center gap-0.5">
        <p className="min-w-0 break-all text-lg font-bold">
          {account.accountNumber}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="w-11 px-0 shrink-0"
          aria-label="Salin nomor rekening"
          title="Salin nomor rekening"
          disabled={copyStatus === 'copying'}
          onClick={() => void copyAccountNumber()}
        >
          <Copy className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
      <p
        role="status"
        className={`text-xs ${copyStatus === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}
      >
        {copyStatus === 'copied'
          ? 'Nomor rekening berhasil disalin.'
          : copyStatus === 'error'
            ? 'Tidak dapat menyalin. Pilih dan salin nomor rekening secara manual.'
            : ''}
      </p>
    </div>
  )
}

function PaymentSubmissionFooter({
  invoice,
}: {
  invoice: ParentInvoiceDetail
}) {
  const [open, setOpen] = useState(false)
  return (
    <footer className="sticky bottom-0 z-20 -mx-4 -mb-5 mt-auto border-t bg-card p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <Button
        type="button"
        className="w-full"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        Kirim bukti pembayaran
      </Button>
      {open ? (
        <PaymentSubmissionDialog
          invoice={invoice}
          onDismiss={() => setOpen(false)}
        />
      ) : null}
    </footer>
  )
}

export function ParentInvoiceDetailPage() {
  const { id = '' } = useParams()
  const query = useParentResource<ParentInvoiceDetail>(
    `invoices/${encodeURIComponent(id)}`,
    {},
    Boolean(id),
  )
  const invoice = query.data
  const awaitingVerification =
    invoice?.status !== 'paid' && invoice?.submissionStatus === 'pending'
  const paymentRejected = invoice?.paymentStatus === 'rejected'
  const latestHistory = useParentResource<Page<PaymentSubmission>>(
    `invoices/${encodeURIComponent(id)}/payment-submissions`,
    { page: 1, limit: awaitingVerification ? 10 : 1 },
    awaitingVerification || paymentRejected,
  )
  const pendingProof = latestHistory.data?.data.find(
    (submission) => submission.status === 'pending',
  )
  const latestSubmission = latestHistory.data?.data[0]
  return (
    <>
      <ParentQueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      >
        {invoice ? (
          <div className="flex min-h-[calc(100dvh-72px-2.5rem)] min-w-0 flex-col gap-4">
            <DetailCard className="flex flex-wrap items-center justify-between gap-2 [&>.invoice-badge]:ml-auto [&>.invoice-badge]:shrink-0 [&>.invoice-badge]:rounded-md">
              <ParentInvoiceNumber key={invoice.id} number={invoice.number} />
              <InvoiceStatusBadge status={invoice.paymentStatus} />
            </DetailCard>
            {invoice.billingBlocked ? (
              <section
                role="status"
                aria-labelledby="parent-invoice-billing-blocked"
                className="grid gap-4 rounded-[var(--radius-lg)] border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3.5 text-[13px] leading-normal"
              >
                <div className="flex items-center gap-2 text-[var(--color-danger)]">
                  <InfoIcon
                    size={18}
                    strokeWidth={2}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                  <h2
                    id="parent-invoice-billing-blocked"
                    className="text-sm font-semibold"
                  >
                    Siswa dinonaktifkan karena tunggakan SPP
                  </h2>
                </div>
                <p className="text-xs text-[var(--color-neutral-600)]">
                  Seluruh tunggakan yang melewati tenggang perlu dilunasi agar
                  blokir SPP dapat dibuka. Bukti yang masih diverifikasi belum
                  menghapus tunggakan.
                </p>
              </section>
            ) : null}
            {awaitingVerification ? (
              <section
                aria-labelledby="parent-invoice-payment-verification"
                className="rounded-[var(--radius-lg)] border border-[var(--color-info-border)] bg-[var(--color-info-bg)] p-3.5 leading-normal"
              >
                <div
                  role="status"
                  className="flex items-center gap-2 text-[var(--color-info-text)]"
                >
                  <InfoIcon
                    size={18}
                    strokeWidth={2}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                  <h2
                    id="parent-invoice-payment-verification"
                    className="text-sm font-semibold"
                  >
                    Bukti pembayaran sedang diverifikasi admin.
                  </h2>
                </div>
                <div className="mt-3">
                  <ParentQueryState
                    pending={latestHistory.isPending}
                    error={latestHistory.error}
                    retry={() => void latestHistory.refetch()}
                  >
                    {pendingProof ? (
                      <PaymentSubmissionProof
                        key={pendingProof.id}
                        path={`/parents/me/invoices/${id}/payment-submissions/${pendingProof.id}/proof`}
                        filename={pendingProof.proofName}
                        label="Lihat Bukti Pembayaran"
                        fullWidth
                      />
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Bukti yang menunggu verifikasi tidak tersedia.
                      </p>
                    )}
                  </ParentQueryState>
                </div>
              </section>
            ) : null}
            <DetailSection title="Informasi Invoice SPP">
              <dl className="grid gap-y-4">
                {[
                  ['Nama Siswa', invoice.studentName],
                  ['Periode Invoice', periodLabel(invoice.period)],
                  ['Jatuh Tempo', dateLabel(invoice.dueDate)],
                ].map(([label, value]) => (
                  <DetailField key={label} label={label}>
                    {value}
                  </DetailField>
                ))}
                {paymentRejected ? (
                  <div>
                    <dt className="text-[11px] font-medium text-muted-foreground">
                      Alasan Penolakan
                    </dt>
                    <dd className="mt-0.5 text-[13px]">
                      <ParentQueryState
                        pending={latestHistory.isPending}
                        error={latestHistory.error}
                        retry={() => void latestHistory.refetch()}
                      >
                        <p className="whitespace-pre-wrap break-words font-semibold">
                          {(latestSubmission?.status === 'rejected' &&
                            latestSubmission.reason) ||
                            'Alasan penolakan belum tersedia.'}
                        </p>
                      </ParentQueryState>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </DetailSection>
            <DetailSection
              title="Rincian Tagihan"
              action={
                <PdfPreviewButton
                  load={() =>
                    apiRequest<Blob>(`/parents/me/invoices/${id}/pdf`, {
                      responseType: 'blob',
                    })
                  }
                  title={invoice.number}
                  errorMessage={parentError}
                />
              }
            >
              <div className="invoices">
                <InvoiceChargeTable invoice={invoice} />
              </div>
            </DetailSection>
            {invoice.bankAccounts.length || invoice.status !== 'paid' ? (
              <DetailSection title="Rekening Bimbel">
                {invoice.bankAccounts.length ? (
                  <InvoiceBankAccountList accounts={invoice.bankAccounts} />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Rekening tujuan belum tersedia pada invoice ini. Hubungi
                    admin bimbel untuk pembayaran.
                  </p>
                )}
              </DetailSection>
            ) : null}
            {invoice.payments.length ? (
              <DetailSection title="Riwayat Pembayaran">
                <ul className="space-y-2">
                  {invoice.payments.map((p) => (
                    <li
                      key={p.id}
                      className="rounded-lg border p-3.5 text-[13px]"
                    >
                      <strong>
                        {rupiah(p.amount)} ·{' '}
                        {p.reversedAt ? 'Pencatatan dibatalkan' : 'Lunas'}
                      </strong>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {timeLabel(p.paidAt)} ·{' '}
                        {p.method === 'cash' ? 'Tunai' : 'Transfer bank'}
                      </p>
                      {p.bankAccount ? (
                        <p className="mt-1 break-words text-xs text-muted-foreground">
                          {p.bankAccount.bankName} ·{' '}
                          {p.bankAccount.accountNumber}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </DetailSection>
            ) : null}
            {invoice.status !== 'paid' &&
            invoice.submissionStatus !== 'pending' &&
            invoice.bankAccounts.length ? (
              <PaymentSubmissionFooter
                key={`${id}-${invoice.version}-${invoice.submissionStatus}`}
                invoice={invoice}
              />
            ) : null}
          </div>
        ) : null}
      </ParentQueryState>
    </>
  )
}

function ParentInvoiceNumber({ number }: { number: string }) {
  const [copyStatus, setCopyStatus] = useState<
    'idle' | 'copying' | 'copied' | 'error'
  >('idle')

  async function copyInvoiceNumber() {
    if (copyStatus === 'copying') return
    setCopyStatus('copying')
    try {
      await navigator.clipboard.writeText(number)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    }
  }

  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1">
        <h2 className="min-w-0 break-words text-[16px] font-bold tracking-tight">
          {number}
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          aria-label="Salin nomor invoice"
          title="Salin nomor invoice"
          disabled={copyStatus === 'copying'}
          onClick={() => void copyInvoiceNumber()}
        >
          {copyStatus === 'copied' ? (
            <Check className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>
      </div>
      <p
        role="status"
        className={
          copyStatus === 'error' ? 'text-xs text-destructive' : 'sr-only'
        }
      >
        {copyStatus === 'copied'
          ? 'Nomor invoice berhasil disalin.'
          : copyStatus === 'error'
            ? 'Nomor invoice gagal disalin. Coba lagi.'
            : ''}
      </p>
    </div>
  )
}
