import { UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'

export function MobileProfileLink({
  to,
  label,
}: {
  to: string
  label: string
}) {
  return (
    <Link
      to={to}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-[var(--color-brand-600)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      aria-label={label}
    >
      <UserRound className="h-5 w-5" aria-hidden="true" />
    </Link>
  )
}
