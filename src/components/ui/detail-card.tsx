import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function DetailCard({
  as: Element = 'div',
  className,
  children,
}: {
  as?: 'div' | 'section'
  className?: string
  children: ReactNode
}) {
  return (
    <Element
      className={cn('min-w-0 rounded-lg border bg-card p-3.5', className)}
    >
      {children}
    </Element>
  )
}

export function DetailSection({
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
    <DetailCard as="section">
      <div className="mb-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="min-w-0 text-[15px] font-bold leading-6">{title}</h2>
          {action}
        </div>
        {description ? (
          <p className="mt-1 text-xs leading-normal text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </DetailCard>
  )
}

export function DetailField({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-[13px] font-semibold [overflow-wrap:anywhere]">
        {children}
      </dd>
    </div>
  )
}
