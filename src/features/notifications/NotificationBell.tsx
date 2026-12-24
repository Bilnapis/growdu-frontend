import { Bell } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useUnreadCount } from './api'

export function NotificationBell({
  audience = 'tutor',
}: {
  audience?: 'tutor' | 'parent'
}) {
  const query = useUnreadCount()
  const count = query.data?.count
  return (
    <Link
      to={`/${audience}/notifications`}
      className="relative grid h-11 w-11 place-items-center rounded-full bg-card text-muted-foreground transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      aria-label={count ? `Notifikasi, ${count} belum dibaca` : 'Notifikasi'}
      title={
        query.isError
          ? 'Buka notifikasi. Jumlah belum dapat diperbarui.'
          : 'Notifikasi'
      }
    >
      <Bell className="h-5 w-5" aria-hidden="true" />
      {count !== undefined && count > 0 ? (
        <span
          aria-hidden="true"
          className="absolute -right-1 -top-1 min-w-5 rounded-full bg-danger px-1 text-center text-[10px] font-bold leading-5 text-white"
        >
          {count > 99 ? '99+' : count}
        </span>
      ) : null}
    </Link>
  )
}
