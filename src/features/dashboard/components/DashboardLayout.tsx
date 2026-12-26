import { useId, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { SidebarClose, SidebarOpen } from 'lucide-react'
import {
  Link,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom'

import {
  SidebarClient,
  type SidebarClientItemId,
} from '@/components/SidebarClient'
import { Button } from '@/components/ui/button'
import { AccountProfileDialog } from '@/features/account/components/AccountProfileDialog'
import { PasswordChangeDialog } from '@/features/account/components/PasswordChangeDialog'
import {
  useCurrentTenant,
  useOwnedTenants,
} from '@/features/tenant-context/hooks/use-owned-tenants'
import { clearAuthSession, getStoredAuthUser } from '@/lib/auth-session'
import {
  clearSelectedTenant,
  getStoredSelectedTenantId,
} from '@/lib/tenant-session'
import { logout } from '@/services/auth.service'
import { useCurrentUser } from '@/hooks/use-current-user'
import { hasMenuAccess } from '@/lib/menu-access'
import { DashboardAccountMenu } from './DashboardAccountMenu'

const sidebarItemIds: readonly SidebarClientItemId[] = [
  'dashboard',
  'students',
  'parents',
  'tutors',
  'staff',
  'study-groups',
  'schedule',
  'rooms',
  'invoices',
  'payroll',
  'reports',
  'announcements',
  'settings',
]

function getActiveItem(pathname: string): SidebarClientItemId {
  const section = pathname.split('/')[1]

  return sidebarItemIds.find((item) => item === section) ?? 'dashboard'
}

function permissionForItem(item: SidebarClientItemId) {
  return item === 'parents' ? 'students' : item
}

export function DashboardLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [accountDialog, setAccountDialog] = useState<{
    kind: 'profile' | 'password'
    returnFocusSelector: string
  } | null>(null)
  const sidebarId = useId()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const user = getStoredAuthUser()
  const currentUserQuery = useCurrentUser()
  const currentUser =
    user?.role === 'operator'
      ? (currentUserQuery.data ?? null)
      : (currentUserQuery.data ?? user)
  const visibleItems = sidebarItemIds.filter((item) =>
    hasMenuAccess(currentUser, permissionForItem(item)),
  )
  const activeItem = getActiveItem(location.pathname)
  const firstMenu = visibleItems[0]
  const canAccess = hasMenuAccess(currentUser, permissionForItem(activeItem))
  const selectedTenantId = user ? getStoredSelectedTenantId(user.id) : null
  const tenantsQuery = useOwnedTenants({ enabled: user?.role === 'owner' })
  const currentTenantQuery = useCurrentTenant({
    enabled: Boolean(user),
  })
  const logoutMutation = useMutation({
    mutationFn: logout,
    onSettled: () => {
      clearAuthSession()
      clearSelectedTenant()
      queryClient.clear()
      void navigate('/login', { replace: true })
    },
  })

  function handleItemSelect(itemId: SidebarClientItemId) {
    void navigate(itemId === 'dashboard' ? '/dashboard' : `/${itemId}`)
  }

  const selectedTenant = tenantsQuery.data?.find(
    (tenant) => tenant.id === selectedTenantId,
  )
  const sidebarTenant = currentTenantQuery.data ?? selectedTenant
  const tenantName =
    sidebarTenant?.name ??
    (user?.role === 'owner' && tenantsQuery.isPending
      ? 'Memuat bimbel...'
      : (user?.tenantName ?? 'Bimbel'))

  const accountName =
    currentUser?.profileName?.trim() ||
    user?.profileName?.trim() ||
    user?.email ||
    'Akun saya'
  const onSwitchTenant =
    user?.role === 'owner' ? () => void navigate('/bimbel/select') : undefined

  return (
    <div className="min-h-screen bg-background text-foreground lg:flex">
      <SidebarClient
        id={sidebarId}
        collapsed={isSidebarCollapsed}
        className="lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto"
        activeItem={activeItem}
        tenantLogoUrl={sidebarTenant?.logoUrl ?? null}
        tenantName={tenantName}
        userRole={user?.role ?? null}
        onItemSelect={handleItemSelect}
        visibleItems={visibleItems}
        mobileAccountMenu={
          <DashboardAccountMenu
            accountName={accountName}
            isLoggingOut={logoutMutation.isPending}
            onLogout={() => logoutMutation.mutate()}
            onSwitchTenant={onSwitchTenant}
            onEditProfile={(returnFocusSelector) =>
              setAccountDialog({ kind: 'profile', returnFocusSelector })
            }
            onChangePassword={(returnFocusSelector) =>
              setAccountDialog({ kind: 'password', returnFocusSelector })
            }
            compact
          />
        }
      />

      <div className="min-w-0 flex-1">
        <header className="hidden h-[61px] items-center justify-end gap-3 border-b border-border bg-card px-5 py-3 lg:flex lg:px-7">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="mr-auto hidden shrink-0 text-muted-foreground lg:inline-flex"
            aria-label={
              isSidebarCollapsed ? 'Perluas sidebar' : 'Perkecil sidebar'
            }
            title={isSidebarCollapsed ? 'Perluas sidebar' : 'Perkecil sidebar'}
            aria-expanded={!isSidebarCollapsed}
            aria-controls={sidebarId}
            onClick={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
          >
            {isSidebarCollapsed ? (
              <SidebarOpen className="h-5 w-5" aria-hidden="true" />
            ) : (
              <SidebarClose className="h-5 w-5" aria-hidden="true" />
            )}
          </Button>
          <DashboardAccountMenu
            accountName={accountName}
            isLoggingOut={logoutMutation.isPending}
            onLogout={() => logoutMutation.mutate()}
            onSwitchTenant={onSwitchTenant}
            onEditProfile={(returnFocusSelector) =>
              setAccountDialog({ kind: 'profile', returnFocusSelector })
            }
            onChangePassword={(returnFocusSelector) =>
              setAccountDialog({ kind: 'password', returnFocusSelector })
            }
          />
        </header>

        <main className="min-w-0 p-5 sm:p-7">
          {user?.role === 'operator' && currentUserQuery.isPending ? (
            <p role="status" className="text-sm text-muted-foreground">
              Memuat hak akses...
            </p>
          ) : user?.role === 'operator' &&
            currentUserQuery.isError &&
            !currentUserQuery.data ? (
            <section
              role="alert"
              className="space-y-3 rounded-lg border bg-card p-6"
            >
              <h1 className="text-xl font-bold">
                Hak akses belum dapat dimuat
              </h1>
              <p className="text-sm text-muted-foreground">
                Periksa koneksi Anda lalu coba kembali.
              </p>
              <Button
                variant="outline"
                onClick={() => void currentUserQuery.refetch()}
              >
                Coba lagi
              </Button>
            </section>
          ) : !canAccess ? (
            activeItem === 'dashboard' && firstMenu ? (
              <Navigate to={`/${firstMenu}`} replace />
            ) : (
              <section
                role="alert"
                className="space-y-3 rounded-lg border bg-card p-6"
              >
                <h1 className="text-xl font-bold">
                  {firstMenu
                    ? 'Anda tidak memiliki akses ke menu ini'
                    : 'Belum ada akses menu'}
                </h1>
                <p className="text-sm text-muted-foreground">
                  Hubungi pemilik bimbel untuk mengatur hak akses Anda.
                </p>
                {firstMenu ? (
                  <Button asChild variant="outline">
                    <Link to={`/${firstMenu}`}>Buka menu yang tersedia</Link>
                  </Button>
                ) : null}
              </section>
            )
          ) : (
            <Outlet />
          )}
        </main>
      </div>
      {accountDialog?.kind === 'profile' ? (
        <AccountProfileDialog
          onDismiss={() => setAccountDialog(null)}
          returnFocusSelector={accountDialog.returnFocusSelector}
        />
      ) : accountDialog?.kind === 'password' ? (
        <PasswordChangeDialog
          onDismiss={() => setAccountDialog(null)}
          returnFocusSelector={accountDialog.returnFocusSelector}
        />
      ) : null}
    </div>
  )
}
