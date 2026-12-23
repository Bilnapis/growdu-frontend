import { useMutation, useQueryClient } from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import {
  Link,
  Outlet,
  matchPath,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { TutorPageHeader } from '@/components/TutorPageHeader'
import { Button } from '@/components/ui/button'
import { clearAuthSession, getStoredAuthUser } from '@/lib/auth-session'
import { clearSelectedTenant } from '@/lib/tenant-session'
import { logout } from '@/services/auth.service'
import { useCurrentTenant } from '@/features/tenant-context/hooks/use-owned-tenants'
import { useParentChildren } from './api'
import { ParentQueryState } from './ParentShared'
import { parentPageHeaders } from './navigation'
import { ParentFilters } from './ParentFilters'

export function ParentLayout() {
  const location = useLocation()
  const reportListSearch =
    typeof location.state === 'string' && location.state.startsWith('?')
      ? location.state
      : ''
  const pageHeader = parentPageHeaders.find(({ path }) =>
    matchPath(path, location.pathname),
  )
  const filterKind =
    pageHeader && 'filterKind' in pageHeader ? pageHeader.filterKind : undefined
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
  const children = useParentChildren()
  const client = useQueryClient()
  const navigate = useNavigate()
  const exit = useMutation({
    mutationFn: logout,
    onSettled: () => {
      clearAuthSession()
      clearSelectedTenant()
      client.clear()
      void navigate('/login', { replace: true })
    },
  })
  return (
    <div className="mx-auto min-h-dvh w-full max-w-[390px] bg-background text-foreground">
      {pageHeader ? (
        <div className="sticky top-0 z-30 border-b bg-card">
          <div className="[&>header]:border-b-0">
            <TutorPageHeader
              title={pageHeader.title}
              action={
                filterKind ? (
                  <ParentFilters key={filterKind} kind={filterKind} />
                ) : undefined
              }
              backTo={
                pageHeader.backTo === '/parent/reports'
                  ? `${pageHeader.backTo}${reportListSearch}`
                  : pageHeader.backTo
              }
              backLabel={
                pageHeader.backTo === '/parent/dashboard'
                  ? 'Kembali ke beranda'
                  : 'Kembali ke daftar'
              }
            />
          </div>
        </div>
      ) : (
        <header className="sticky top-0 z-30 border-b bg-card">
          <div className="flex min-h-[72px] items-center justify-between gap-3 px-4 py-4">
            <Link
              to="/parent/dashboard"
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
                  Orang tua
                </span>
              </span>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              disabled={exit.isPending}
              onClick={() => exit.mutate()}
            >
              <LogOut size={16} aria-hidden="true" />
              {exit.isPending ? 'Keluar…' : 'Keluar'}
            </Button>
          </div>
        </header>
      )}
      <main className="space-y-5 px-4 py-5">
        <ParentQueryState
          pending={children.isPending}
          error={children.error}
          retry={() => void children.refetch()}
        >
          {children.data?.length === 0 ? (
            <div className="rounded-xl border bg-card p-5">
              <h1 className="font-bold">Belum ada anak terhubung</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Hubungi admin bimbel untuk menghubungkan akun Anda dengan data
                anak.
              </p>
            </div>
          ) : (
            <Outlet />
          )}
        </ParentQueryState>
      </main>
    </div>
  )
}
