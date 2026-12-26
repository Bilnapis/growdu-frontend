import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export function ProfileDetailLayout({
  children,
  loadingLabel,
}: {
  children: ReactNode
  loadingLabel?: string
}) {
  return (
    <div
      role={loadingLabel ? 'status' : undefined}
      aria-label={loadingLabel}
      className={cn(
        'grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]',
        loadingLabel && 'animate-pulse',
      )}
    >
      {children}
    </div>
  )
}

export function ProfileSummary({
  label,
  name,
  status,
  children,
}: {
  label: string
  name: string
  status: 'active' | 'inactive'
  children?: ReactNode
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toLocaleUpperCase('id-ID')

  return (
    <section
      aria-label={label}
      className="flex items-center gap-4 rounded-lg border border-border bg-card p-5"
    >
      <div
        aria-hidden="true"
        className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-[var(--color-primary-soft)] text-xl font-extrabold text-[var(--color-brand-700)]"
      >
        {initials}
      </div>
      <div className="min-w-0 space-y-2">
        <h2 className="break-words text-xl font-bold">{name}</h2>
        <span
          className={cn(
            'inline-flex rounded-md px-2.5 py-1 text-xs font-bold',
            status === 'active'
              ? 'bg-[var(--color-success-bg)] text-[var(--color-success)]'
              : 'bg-muted text-muted-foreground',
          )}
        >
          {status === 'active' ? 'Aktif' : 'Nonaktif'}
        </span>
        {children}
      </div>
    </section>
  )
}

export function ProfileDetailSection({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section
      aria-label={title}
      className="space-y-4 rounded-lg border border-border bg-card p-5"
    >
      <div className="space-y-1">
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="text-[13px] leading-snug text-muted-foreground">
          {description}
        </p>
      </div>
      {children}
    </section>
  )
}

export function ProfileDetailField({
  label,
  value,
}: {
  label: string
  value: string | null
}) {
  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-xs font-bold text-muted-foreground">{label}</dt>
      <dd className="whitespace-pre-line break-words text-sm font-semibold">
        {value?.trim() || 'Belum diisi'}
      </dd>
    </div>
  )
}

export function ProfileDetailEmpty({
  icon,
  children,
}: {
  icon: ReactNode
  children: ReactNode
}) {
  return (
    <div className="rounded-md border border-border bg-[var(--color-bg)] p-4 text-sm text-muted-foreground">
      <div className="mb-2">{icon}</div>
      {children}
    </div>
  )
}
