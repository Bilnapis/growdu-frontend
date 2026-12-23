import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import type { ReportStatus } from './api'
import { monthLabel } from './format'
import { ReportBadge } from './ReportShared'

export function ReportListCard({
  title,
  period,
  status,
  fields,
  to,
  state,
  detailLabel,
}: {
  title: string
  period: string
  status: ReportStatus
  fields: { icon: LucideIcon; label: string; value: string }[]
  to: string
  state?: string
  detailLabel: string
}) {
  return (
    <article className="min-w-0 rounded-xl bg-card p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-36">
          <h2 className="break-words text-sm font-bold">{title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {monthLabel(period)}
          </p>
        </div>
        <ReportBadge status={status} />
      </div>
      <div className="my-3.5 border-t" />
      <div className="grid gap-3 text-xs">
        {fields.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-start gap-2">
            <Icon
              className="mt-0.5 h-[18px] w-[18px] shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[10px] text-muted-foreground">{label}</p>
              <p className="break-words font-semibold">{value}</p>
            </div>
          </div>
        ))}
      </div>
      <Button asChild size="sm" className="mt-4 w-full">
        <Link
          to={to}
          state={state}
          aria-label={`Lihat detail laporan ${detailLabel}`}
        >
          Lihat detail laporan
        </Link>
      </Button>
    </article>
  )
}
