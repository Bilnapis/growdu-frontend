import type { ReactNode } from 'react'
import { TutorPageHeader } from '@/components/TutorPageHeader'
import { cn } from '@/lib/utils'
import './reports.css'

export function TutorReportLayout({
  title,
  children,
  backTo = '/tutor/reports',
  backLabel = 'Kembali ke daftar laporan',
  onBack,
  className,
}: {
  title: string
  children: ReactNode
  backTo?: string
  backLabel?: string
  onBack?: () => void
  className?: string
}) {
  return (
    <main className="min-h-dvh bg-background">
      <div className="mx-auto w-full max-w-[var(--width-tutor-report)]">
        <TutorPageHeader
          title={title}
          backLabel={backLabel}
          {...(onBack ? { onBack } : { backTo })}
        />
        <div className={cn('learning-reports lr-tutor', className)}>
          {children}
        </div>
      </div>
    </main>
  )
}
