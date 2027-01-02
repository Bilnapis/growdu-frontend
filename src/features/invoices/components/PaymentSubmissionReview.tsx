import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogButton,
  DialogFooter,
  DialogForm,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  reviewSubmission,
  submissionLabels,
  type PaymentSubmission,
} from '../api/payment-submissions-api'
import {
  useInvoiceMutation,
  useInvoiceSubmissionProof,
} from '../hooks/use-invoices'
import { invoiceError, rupiah, timeLabel } from '../invoice-format'
import { InvoiceError } from './InvoiceShared'

export function PaymentSubmissionReviewDialog({
  submission,
  onDismiss,
}: {
  submission: PaymentSubmission
  onDismiss: () => void
}) {
  const client = useQueryClient()
  const reasonId = useId()
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const review = useInvoiceMutation(
    (input: { decision: 'approvals' | 'rejections'; reason?: string }) =>
      reviewSubmission(
        submission.invoiceId,
        submission.id,
        input.decision,
        input.reason,
      ),
  )
  const canReview = submission.status === 'pending'
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      !canReview ||
      review.isPending ||
      (rejecting && reason.trim().length < 3)
    )
      return
    review.mutate(
      rejecting
        ? { decision: 'rejections', reason: reason.trim() }
        : { decision: 'approvals' },
      {
        onSuccess: () => {
          onDismiss()
        },
        onError: () => {
          void client.invalidateQueries({ queryKey: ['invoices'] })
        },
      },
    )
  }
  return (
    <Dialog
      title="Verifikasi Pembayaran"
      isPending={review.isPending}
      onDismiss={onDismiss}
      size="default"
      initialFocusSelector="[data-payment-proof-heading]"
    >
      <DialogForm aria-busy={review.isPending} onSubmit={submit}>
        <DialogBody>
          <div className="rounded-md border p-4">
            <dl className="grid gap-3 text-sm sm:grid-cols-2 md:grid-cols-4">
              <div>
                <dt className="text-xs text-muted-foreground">Kode Invoice</dt>
                <dd className="mt-1 break-words font-semibold">
                  {submission.invoiceNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Nama Siswa</dt>
                <dd className="mt-1 font-semibold">{submission.studentName}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  Metode Pembayaran
                </dt>
                <dd className="mt-1 font-semibold">Transfer Bank</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  Nominal Pembayaran
                </dt>
                <dd className="mt-1 font-semibold">
                  {rupiah(submission.amount)}
                </dd>
              </div>
              {submission.bankAccount ? (
                <div className="sm:col-span-2 md:col-span-4">
                  <dt className="text-xs text-muted-foreground">
                    Rekening tujuan
                  </dt>
                  <dd className="mt-1 break-words font-semibold">
                    {submission.bankAccount.bankName} ·{' '}
                    {submission.bankAccount.accountNumber}
                    {' · a.n. '}
                    {submission.bankAccount.accountHolder}
                  </dd>
                </div>
              ) : null}
              {submission.reference ? (
                <div className="sm:col-span-2 md:col-span-4">
                  <dt className="text-xs text-muted-foreground">Referensi</dt>
                  <dd className="mt-1 break-words">{submission.reference}</dd>
                </div>
              ) : null}
            </dl>
          </div>
          {submission.note ? (
            <p className="whitespace-pre-wrap break-words text-sm">
              {submission.note}
            </p>
          ) : null}
          <PaymentSubmissionReviewProof submission={submission} />
          {canReview ? (
            rejecting ? (
              <div className="space-y-2">
                <label
                  htmlFor={reasonId}
                  className="block text-[13px] font-semibold"
                >
                  Alasan Penolakan
                </label>
                <Input
                  id={reasonId}
                  value={reason}
                  minLength={3}
                  maxLength={1000}
                  required
                  autoFocus
                  disabled={review.isPending}
                  aria-describedby={`${reasonId}-help`}
                  onChange={(event) => setReason(event.target.value)}
                />
                <p
                  id={`${reasonId}-help`}
                  className="text-xs text-muted-foreground"
                >
                  Tuliskan minimal 3 karakter. Alasan ini dapat dibaca orang tua
                  saat mengirim ulang bukti.
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Pastikan dana sebesar {rupiah(submission.amount)} sudah masuk ke
                rekening bimbel. Menyetujui pembayaran akan mengubah status
                invoice menjadi Lunas.
              </p>
            )
          ) : (
            <p role="status" className="text-sm text-muted-foreground">
              Pengajuan ini sudah ditinjau atau dibatalkan. Status terbaru:{' '}
              {submissionLabels[submission.status]}.
            </p>
          )}
          {submission.reason ? (
            <p className="whitespace-pre-wrap break-words text-sm">
              {submission.reason}
            </p>
          ) : null}
          {review.error ? (
            <p role="alert" className="text-sm text-destructive">
              {invoiceError(review.error)}
            </p>
          ) : null}
        </DialogBody>
        <DialogFooter>
          {canReview ? (
            <>
              {rejecting ? (
                <DialogButton
                  variant="outline"
                  disabled={review.isPending}
                  onClick={() => {
                    review.reset()
                    setRejecting(false)
                  }}
                >
                  Kembali
                </DialogButton>
              ) : null}
              {rejecting ? (
                <DialogButton
                  type="submit"
                  variant="destructive"
                  disabled={review.isPending || reason.trim().length < 3}
                >
                  {review.isPending ? 'Memproses…' : 'Konfirmasi Penolakan'}
                </DialogButton>
              ) : (
                <>
                  <DialogButton
                    variant="destructive"
                    disabled={review.isPending}
                    onClick={() => {
                      review.reset()
                      setRejecting(true)
                    }}
                  >
                    Tolak Pembayaran
                  </DialogButton>
                  <DialogButton type="submit" disabled={review.isPending}>
                    {review.isPending ? 'Memproses…' : 'Setujui Pembayaran'}
                  </DialogButton>
                </>
              )}
            </>
          ) : (
            <DialogButton
              variant="outline"
              disabled={review.isPending}
              onClick={onDismiss}
            >
              Tutup
            </DialogButton>
          )}
        </DialogFooter>
      </DialogForm>
    </Dialog>
  )
}

function PaymentSubmissionReviewProof({
  submission,
}: {
  submission: PaymentSubmission
}) {
  const titleId = useId()
  const preview = useInvoiceSubmissionProof(submission.invoiceId, submission.id)
  return (
    <section
      className="space-y-1 rounded-md border p-4"
      aria-labelledby={titleId}
    >
      <h3
        id={titleId}
        data-payment-proof-heading
        tabIndex={-1}
        className="text-base font-bold"
      >
        Bukti Pembayaran
      </h3>
      <p className="break-words text-xs text-muted-foreground">
        Dikirim {timeLabel(submission.createdAt)}
      </p>
      {preview.isPending ? (
        <p role="status" className="text-sm text-muted-foreground">
          Memuat bukti pembayaran…
        </p>
      ) : preview.isError ? (
        <InvoiceError
          error={preview.error}
          retrySize="lg"
          retry={() => void preview.refetch()}
        />
      ) : (
        <PaymentSubmissionProofImage
          blob={preview.data}
          invoiceNumber={submission.invoiceNumber}
          filename={submission.proofName}
        />
      )}
    </section>
  )
}

function PaymentSubmissionProofImage({
  blob,
  invoiceNumber,
  filename,
}: {
  blob: Blob
  invoiceNumber: string
  filename: string
}) {
  const image = useRef<HTMLImageElement>(null)
  const downloadLink = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(blob)
    if (image.current) image.current.src = url
    if (downloadLink.current) downloadLink.current.href = url
    return () => URL.revokeObjectURL(url)
  }, [blob])
  return (
    <div className="relative overflow-hidden rounded-md border">
      <img
        ref={image}
        alt={`Bukti pembayaran ${invoiceNumber}`}
        className="max-h-[50dvh] w-full object-contain"
      />
      <Button
        asChild
        variant="outline"
        size="lg"
        className="absolute right-3 top-3 w-11 bg-card px-0 shadow-sm"
      >
        <a
          ref={downloadLink}
          download={filename}
          aria-label="Unduh bukti pembayaran"
          title="Unduh bukti pembayaran"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
        </a>
      </Button>
    </div>
  )
}
