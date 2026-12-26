import { CalendarDays, ReceiptText, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { InvoiceListItem } from '../api/invoices-api'
import { dateLabel, periodLabel, rupiah } from '../invoice-format'
import { InvoiceStatusBadge } from './InvoiceShared'

export function InvoiceSummaryCard({
  invoice,
  detailPath,
  className,
}: {
  invoice: Pick<
    InvoiceListItem,
    'number' | 'studentName' | 'period' | 'dueDate' | 'total' | 'paymentStatus'
  >
  detailPath: string
  className?: string
}) {
  const items = [
    { icon: ReceiptText, label: 'Nomor Invoice', value: invoice.number },
    {
      icon: CalendarDays,
      label: 'Jatuh Tempo',
      value: dateLabel(invoice.dueDate),
    },
    { icon: Wallet, label: 'Total Tagihan', value: rupiah(invoice.total) },
  ]

  return (
    <article className={cn('rounded-xl bg-card p-3.5', className)}>
      <div className="flex items-start justify-between gap-3 [&>.invoice-badge]:shrink-0 [&>.invoice-badge]:rounded-full [&>.invoice-badge]:text-[10px] [&>.invoice-badge]:font-semibold">
        <div className="min-w-0">
          <h3 className="break-words text-sm font-bold">
            {invoice.studentName}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {periodLabel(invoice.period)}
          </p>
        </div>
        <InvoiceStatusBadge status={invoice.paymentStatus} />
      </div>

      <div className="my-3.5 border-t" />

      <dl className="grid gap-3">
        {items.map(({ icon: Icon, label, value }) => (
          <div
            key={label}
            className="grid grid-cols-[18px_minmax(0,1fr)] gap-x-2"
          >
            <Icon
              className="row-span-2 mt-0.5 h-[18px] w-[18px] text-muted-foreground"
              aria-hidden="true"
            />
            <dt className="text-[10px] text-muted-foreground">{label}</dt>
            <dd className="col-start-2 break-words text-xs font-semibold">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <Button asChild size="sm" className="mt-4 w-full">
        <Link
          to={detailPath}
          aria-label={`Lihat Invoice SPP ${invoice.number} untuk ${invoice.studentName}`}
        >
          Lihat Invoice SPP
        </Link>
      </Button>
    </article>
  )
}
