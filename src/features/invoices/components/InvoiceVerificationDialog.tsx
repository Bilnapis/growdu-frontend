import {
  Dialog,
  DialogBody,
  DialogButton,
  DialogFooter,
} from '@/components/ui/dialog'
import { useInvoiceSubmissions } from '../hooks/use-invoices'
import { InvoiceError } from './InvoiceShared'
import { PaymentSubmissionReviewDialog } from './PaymentSubmissionReview'

export function InvoiceVerificationDialog({
  id,
  onDismiss,
}: {
  id: string
  onDismiss: () => void
}) {
  const query = useInvoiceSubmissions(id)
  const submission = query.data?.data[0]
  if (submission && !query.isError) {
    return (
      <PaymentSubmissionReviewDialog
        key={submission.id}
        submission={submission}
        onDismiss={onDismiss}
      />
    )
  }
  return (
    <Dialog title="Verifikasi Pembayaran" onDismiss={onDismiss} size="default">
      <DialogBody>
        {query.isPending ? (
          <p role="status" className="text-sm text-muted-foreground">
            Memuat pengajuan pembayaran…
          </p>
        ) : query.isError ? (
          <InvoiceError
            error={query.error}
            retry={() => void query.refetch()}
          />
        ) : (
          <p role="status" className="text-sm text-muted-foreground">
            Belum ada bukti pembayaran yang dapat diverifikasi untuk invoice
            ini.
          </p>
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
