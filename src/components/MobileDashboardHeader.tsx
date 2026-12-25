import { Link } from 'react-router-dom'
import { NotificationBell } from '@/features/notifications/NotificationBell'
import { useCurrentTenant } from '@/features/tenant-context/hooks/use-owned-tenants'
import { getStoredAuthUser } from '@/lib/auth-session'
import { MobileProfileLink } from './MobileProfileLink'

export function MobileDashboardHeader({
  audience,
}: {
  audience: 'parent' | 'tutor'
}) {
  const user = getStoredAuthUser()
  const tenant = useCurrentTenant()
  const tenantName = tenant.data?.name ?? user?.tenantName ?? 'Bimbel'
  const tenantInitials = tenantName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toLocaleUpperCase('id-ID')
  const roleLabel = audience === 'parent' ? 'Orang tua' : 'Tentor'

  return (
    <header className="sticky top-0 z-30 border-b bg-card">
      <div className="flex min-h-[72px] items-center justify-between gap-3 px-4 py-4">
        <Link
          to={`/${audience}/dashboard`}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg focus-visible:ring-2 focus-visible:ring-ring"
        >
          {tenant.data?.logoUrl ? (
            <img
              src={tenant.data.logoUrl}
              alt=""
              className="h-[38px] w-[38px] shrink-0 rounded-lg border border-border object-cover"
            />
          ) : (
            <span
              className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-lg bg-primary text-base font-bold leading-[1.3] text-primary-foreground"
              aria-hidden="true"
            >
              {tenantInitials || 'B'}
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-base font-bold leading-[1.2] text-foreground">
              {tenantName}
            </span>
            <span className="mt-0.5 block truncate text-xs leading-[1.2] text-muted-foreground">
              {roleLabel}
            </span>
          </span>
        </Link>
        <NotificationBell audience={audience} />
        <MobileProfileLink
          to={`/${audience}/profile`}
          label={audience === 'parent' ? 'Profil orang tua' : 'Profil tentor'}
        />
      </div>
    </header>
  )
}
