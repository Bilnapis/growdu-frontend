import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

type TutorPageHeaderProps = {
  title: string
  backLabel?: string
  action?: ReactNode
} & (
  { backTo?: string; onBack?: never } | { backTo?: never; onBack: () => void }
)

const backButtonClassName =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

export function TutorPageHeader({
  title,
  backLabel = 'Kembali ke dashboard',
  backTo = '/tutor/dashboard',
  onBack,
  action,
}: TutorPageHeaderProps) {
  return (
    <header className="sticky top-0 z-30 grid min-h-[72px] grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-2.5 border-b bg-card px-4 py-2">
      {onBack ? (
        <button
          type="button"
          aria-label={backLabel}
          className={backButtonClassName}
          onClick={onBack}
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : (
        <Link
          to={backTo}
          aria-label={backLabel}
          className={backButtonClassName}
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </Link>
      )}
      <h1 className="min-w-0 break-words text-center text-base font-bold leading-6">
        {title}
      </h1>
      {action}
    </header>
  )
}
