import type { ReactNode } from 'react'
import { ReceiptText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PdfPreviewButton } from '@/components/ui/pdf-preview-button'
import {
  getInvoicePdf,
  invoicePaymentStatusLabels,
  type InvoiceDetail,
  type InvoicePaymentStatus,
} from '../api/invoices-api'
import { dateLabel, invoiceError, periodLabel, rupiah } from '../invoice-format'

export function InvoiceStatusBadge({
  status,
}: {
  status: InvoicePaymentStatus
}) {
  return (
    <span className={`invoice-badge invoice-badge-${status}`}>
      {invoicePaymentStatusLabels[status]}
    </span>
  )
}
export function InvoicePanel({
  title,
  description,
  action,
  children,
}: {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="invoice-panel">
      <header className="invoice-panel-heading">
        <div>
          <h2>{title}</h2>
          {description ? <p>{description}</p> : null}
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}
export function InvoiceError({
  error,
  retry,
  retrySize = 'sm',
}: {
  error: unknown
  retry?: () => void
  retrySize?: 'sm' | 'lg'
}) {
  return (
    <div className="invoice-feedback" role="alert">
      <p>{invoiceError(error)}</p>
      {retry ? (
        <Button type="button" variant="outline" size={retrySize} onClick={retry}>
          Muat ulang
        </Button>
      ) : null}
    </div>
  )
}
export function InvoiceLoading() {
  return (
    <div role="status" className="invoice-loading">
      <ReceiptText aria-hidden="true" />
      <p>Memuat invoice SPP...</p>
      <div className="invoice-skeleton motion-safe:animate-pulse" />
    </div>
  )
}
export function InvoiceChargeTable({
  invoice,
  showTotal = true,
}: {
  invoice: Pick<InvoiceDetail, 'items' | 'total'>
  showTotal?: boolean
}) {
  return (
    <>
      <div className="invoice-table-scroll">
        <table className="invoice-charge-table">
          <thead>
            <tr>
              <th scope="col">Layanan</th>
              <th scope="col">Kuantitas</th>
              <th scope="col">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item) => (
              <tr key={item.id}>
                <td>{item.description}</td>
                <td>
                  {item.kind === 'discount'
                    ? '—'
                    : `${item.quantity}${item.kind === 'tuition' ? ' Bulan' : ''}`}
                </td>
                <td>{rupiah(item.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showTotal ? (
        <div className="invoice-total">
          <span>Total Pembayaran:</span>
          <strong>{rupiah(invoice.total)}</strong>
        </div>
      ) : null}
    </>
  )
}
export function InvoiceBrief({
  invoice,
  showTotal = true,
}: {
  invoice: InvoiceDetail
  showTotal?: boolean
}) {
  return (
    <div className="invoice-brief">
      <div className="invoice-brief-title">
        <div>
          <span>Kode Invoice</span>
          <strong>{invoice.number}</strong>
        </div>
        <InvoiceStatusBadge status={invoice.paymentStatus} />
      </div>
      <dl className="invoice-brief-fields">
        <div>
          <dt>Nama Siswa</dt>
          <dd>{invoice.studentName}</dd>
        </div>
        <div>
          <dt>Kelompok Belajar</dt>
          <dd>
            {invoice.groups.map((g) => g.name).join(', ') ||
              'Belum ada kelompok'}
          </dd>
        </div>
        <div>
          <dt>Periode SPP</dt>
          <dd>{periodLabel(invoice.period)}</dd>
        </div>
      </dl>
      <InvoiceChargeTable invoice={invoice} showTotal={showTotal} />
    </div>
  )
}
export function InvoicePdfButton({
  id,
  number,
}: {
  id: string
  number: string
}) {
  return (
    <PdfPreviewButton
      load={() => getInvoicePdf(id)}
      title={number}
      errorMessage={invoiceError}
    />
  )
}
export function InvoiceMetadata({ invoice }: { invoice: InvoiceDetail }) {
  return (
    <dl className="invoice-metadata">
      {[
        ['Nomor Invoice', invoice.number],
        ['Periode Invoice', periodLabel(invoice.period)],
        ['Tanggal Terbit', dateLabel(invoice.issuedDate)],
        ['Jatuh Tempo', dateLabel(invoice.dueDate)],
      ].map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
