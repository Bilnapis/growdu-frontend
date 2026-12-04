import type { LucideIcon } from 'lucide-react'

type TableEmptyStateProps = {
  icon: LucideIcon
  title: string
  description: string
}

export function TableEmptyState({
  icon: Icon,
  title,
  description,
}: TableEmptyStateProps) {
  return (
    <div className="grid min-h-48 place-items-center p-6 text-center">
      <div>
        <Icon
          className="mx-auto h-6 w-6 text-muted-foreground"
          aria-hidden="true"
        />
        <p className="mt-3 text-base font-medium leading-6 text-foreground">
          {title}
        </p>
        <p className="mt-1 text-sm font-normal leading-5 text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  )
}
