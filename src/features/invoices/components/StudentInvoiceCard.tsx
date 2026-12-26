import { useInvoiceAccess, useInvoices } from '../hooks/use-invoices'
import { InvoiceError, InvoicePanel } from './InvoiceShared'
import { InvoiceSummaryCard } from './InvoiceSummaryCard'
import '../invoices.css'

export function StudentInvoiceCard({ studentId }: { studentId: string }) {
  const access = useInvoiceAccess()
  const invoices = useInvoices({ studentId, page: 1, limit: 1 }, access)
  if (!access) return null
  const latest = invoices.data?.data[0]

  return (
    <div className="invoices">
      <InvoicePanel
        title="Invoice SPP Terakhir"
        description="Ringkasan tagihan SPP terbaru siswa."
      >
        {invoices.isPending ? (
          <p role="status" className="text-sm">
            Memuat invoice...
          </p>
        ) : invoices.isError ? (
          <InvoiceError
            error={invoices.error}
            retry={() => void invoices.refetch()}
          />
        ) : latest ? (
          <InvoiceSummaryCard
            invoice={latest}
            detailPath={`/invoices/${latest.id}`}
            className="border border-border"
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            Belum ada invoice SPP untuk siswa ini.
          </p>
        )}
      </InvoicePanel>
    </div>
  )
}
