import { InvoiceManagement } from '@/features/invoices/components/InvoiceManagement'
import { PaymentSubmissionQueue } from '@/features/invoices/components/PaymentSubmissionQueue'
import { Link, useSearchParams } from 'react-router-dom'
export function InvoicesPage() {
  const [params] = useSearchParams()
  const verification = params.get('view') === 'verification'
  return (
    <>
      <nav
        aria-label="Bagian invoice SPP"
        className="mb-5 flex flex-wrap gap-2"
      >
        <Link
          className="rounded-lg border px-4 py-3 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring"
          aria-current={!verification ? 'page' : undefined}
          to="/invoices"
        >
          Daftar invoice
        </Link>
        <Link
          className="rounded-lg border px-4 py-3 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring"
          aria-current={verification ? 'page' : undefined}
          to="/invoices?view=verification"
        >
          Verifikasi pembayaran
        </Link>
      </nav>
      {verification ? <PaymentSubmissionQueue /> : <InvoiceManagement />}
    </>
  )
}
