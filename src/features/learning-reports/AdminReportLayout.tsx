import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import './reports.css'

export function AdminReportLayout({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={cn('learning-reports', className)}>{children}</div>
}

export function AdminReportBack({ period }: { period: string }) {
  return (
    <Link className="lr-back" to={'/reports?period=' + period}>
      ← Kembali ke daftar laporan
    </Link>
  )
}
