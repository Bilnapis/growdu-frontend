import type { LucideIcon } from 'lucide-react'
import { useId } from 'react'
import { Link } from 'react-router-dom'

const menuColors = {
  schedule: {
    background: 'bg-[var(--color-menu-schedule-bg)]',
    icon: 'text-[color:var(--color-menu-schedule-icon)]',
  },
  students: {
    background: 'bg-[var(--color-menu-students-bg)]',
    icon: 'text-[color:var(--color-menu-students-icon)]',
  },
  reports: {
    background: 'bg-[var(--color-menu-reports-bg)]',
    icon: 'text-[color:var(--color-menu-reports-icon)]',
  },
  payroll: {
    background: 'bg-[var(--color-menu-payroll-bg)]',
    icon: 'text-[color:var(--color-menu-payroll-icon)]',
  },
  invoices: {
    background: 'bg-[var(--color-menu-invoices-bg)]',
    icon: 'text-[color:var(--color-menu-invoices-icon)]',
  },
}

type MenuItem = {
  category: keyof typeof menuColors
  label: string
  icon: LucideIcon
  to: string
}

export function MobileDashboardMenu({ items }: { items: readonly MenuItem[] }) {
  const titleId = useId()

  return (
    <section aria-labelledby={titleId}>
      <h2 id={titleId} className="text-[15px] font-bold">
        Menu
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {items.map(({ category, label, icon: Icon, to }) => (
          <Link
            key={to}
            to={to}
            className={`flex min-h-[76px] flex-col items-center justify-center gap-3 rounded-lg border p-4 text-center text-xs font-semibold text-foreground shadow-sm focus-visible:ring-2 focus-visible:ring-ring ${menuColors[category].background}`}
          >
            <Icon
              className={`h-6 w-6 ${menuColors[category].icon}`}
              aria-hidden="true"
            />
            {label}
          </Link>
        ))}
      </div>
    </section>
  )
}
