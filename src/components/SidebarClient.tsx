import { type ReactNode, useEffect, useId, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  BookOpen,
  CalendarDays,
  DoorOpen,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  Menu,
  Receipt,
  Settings,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import growduLogo from '@/assets/logo-long.png'
import growduMark from '@/assets/logo-square.png'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

export type SidebarClientItemId =
  | 'dashboard'
  | 'students'
  | 'parents'
  | 'tutors'
  | 'staff'
  | 'study-groups'
  | 'schedule'
  | 'rooms'
  | 'invoices'
  | 'payroll'
  | 'reports'
  | 'announcements'
  | 'settings'

type SidebarClientItem = {
  id: SidebarClientItemId
  label: string
  icon: LucideIcon
}

const sidebarClientItems: readonly SidebarClientItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', label: 'Siswa & Orang Tua', icon: Users },
  { id: 'tutors', label: 'Tentor', icon: GraduationCap },
  { id: 'staff', label: 'User/Pegawai', icon: UserCog },
  { id: 'study-groups', label: 'Kelompok Belajar', icon: BookOpen },
  { id: 'schedule', label: 'Jadwal', icon: CalendarDays },
  { id: 'rooms', label: 'Ruangan', icon: DoorOpen },
  { id: 'invoices', label: 'Invoice SPP', icon: Receipt },
  { id: 'payroll', label: 'Penggajian', icon: Wallet },
  { id: 'reports', label: 'Laporan', icon: FileText },
  { id: 'announcements', label: 'Pengumuman', icon: Megaphone },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
]

const familyItems = [
  { id: 'students', label: 'Siswa', icon: Users },
  { id: 'parents', label: 'Orang Tua', icon: Users },
] as const

type SidebarClientProps = {
  id?: string
  collapsed?: boolean
  activeItem: SidebarClientItemId
  onItemSelect: (itemId: SidebarClientItemId) => void
  tenantName: string
  tenantLogoUrl?: string | null
  userRole?: string | null
  className?: string
  visibleItems?: readonly SidebarClientItemId[]
  mobileAccountMenu?: ReactNode
}

export function SidebarClient({
  id,
  collapsed = false,
  activeItem,
  onItemSelect,
  tenantName,
  tenantLogoUrl,
  userRole,
  className,
  visibleItems,
  mobileAccountMenu,
}: SidebarClientProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [familyToggle, setFamilyToggle] = useState<{
    item: SidebarClientItemId
    open: boolean
  } | null>(null)
  const dialogId = useId()
  const roleLabel = getRoleLabel(userRole)
  const familyActive = activeItem === 'students' || activeItem === 'parents'
  const familyOpen =
    familyToggle?.item === activeItem ? familyToggle.open : familyActive

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)')
    function handleResize(event: MediaQueryListEvent) {
      if (event.matches) setIsMenuOpen(false)
    }
    desktop.addEventListener('change', handleResize)
    return () => desktop.removeEventListener('change', handleResize)
  }, [])

  const tenantLogo = tenantLogoUrl ? (
    <img
      src={tenantLogoUrl}
      alt={`Logo ${tenantName}`}
      className="h-[38px] w-[38px] shrink-0 rounded-lg border border-border object-cover"
    />
  ) : (
    <div
      className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-lg bg-primary text-base font-bold leading-[1.3] text-primary-foreground"
      aria-hidden="true"
    >
      {getInitials(tenantName)}
    </div>
  )

  const tenantInfo = (
    <div className={cn('min-w-0 flex-1', collapsed && 'lg:sr-only')}>
      <p className="truncate text-base font-bold leading-[1.2] text-foreground">
        {tenantName}
      </p>
      <p className="mt-0.5 truncate text-xs leading-[1.2] text-muted-foreground">
        {roleLabel}
      </p>
    </div>
  )

  const renderNavigation = (surface: 'desktop' | 'mobile') => (
    <nav aria-label="Navigasi operasional bimbel">
      <ul className="grid gap-1">
        {sidebarClientItems
          .filter(({ id }) => !visibleItems || visibleItems.includes(id))
          .map(({ id, label, icon: Icon }) => {
            if (id === 'students') {
              const submenuId = `${dialogId}-family-${surface}`
              return (
                <li
                  key={id}
                  className={cn(
                    'rounded-2xl',
                    (familyOpen || familyActive) &&
                      'bg-[var(--color-primary-soft)] px-1.5',
                    collapsed && (familyOpen || familyActive) && 'lg:px-1',
                  )}
                >
                  <button
                    type="button"
                    className={cn(
                      'flex min-h-11 w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-start text-[13px] font-semibold leading-[1.3] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                      familyOpen || familyActive
                        ? 'px-2.5 text-primary-text'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                      collapsed && 'lg:justify-center lg:px-0',
                    )}
                    aria-expanded={familyOpen}
                    aria-controls={submenuId}
                    title={collapsed ? label : undefined}
                    onClick={() =>
                      setFamilyToggle({ item: activeItem, open: !familyOpen })
                    }
                  >
                    <Icon
                      className="h-[18px] w-[18px] shrink-0"
                      aria-hidden="true"
                    />
                    <span className={cn('flex-1', collapsed && 'lg:sr-only')}>
                      {label}
                    </span>
                  </button>
                  <ul
                    id={submenuId}
                    hidden={!familyOpen}
                    className="mt-1 space-y-2 pb-2 px-1"
                  >
                    {familyItems.map(
                      ({ id: childId, label: childLabel, icon: ChildIcon }) => (
                        <li key={childId}>
                          <Link
                            to={`/${childId}`}
                            aria-current={
                              activeItem === childId ? 'page' : undefined
                            }
                            title={collapsed ? childLabel : undefined}
                            className={cn(
                              'flex min-h-12 items-center gap-2.5 rounded-2xl px-4 py-2 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                              collapsed && 'lg:justify-center lg:px-0',
                              activeItem === childId
                                ? 'bg-primary text-white'
                                : 'bg-card text-foreground hover:bg-accent',
                            )}
                            onClick={() => {
                              setFamilyToggle(null)
                              setIsMenuOpen(false)
                            }}
                          >
                            <ChildIcon
                              className="h-4 w-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span className={cn(collapsed && 'lg:sr-only')}>
                              {childLabel}
                            </span>
                          </Link>
                        </li>
                      ),
                    )}
                  </ul>
                </li>
              )
            }
            const isActive = activeItem === id

            return (
              <li key={id}>
                <button
                  type="button"
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-md px-4 py-3.5 text-left text-[13px] font-semibold leading-[1.3] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                    collapsed && 'lg:justify-center',
                    isActive
                      ? 'bg-primary text-white'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  )}
                  aria-current={isActive ? 'page' : undefined}
                  title={collapsed ? label : undefined}
                  onClick={() => {
                    setIsMenuOpen(false)
                    onItemSelect(id)
                  }}
                >
                  <Icon
                    className="h-[18px] w-[18px] shrink-0"
                    aria-hidden="true"
                  />
                  <span className={cn(collapsed && 'lg:sr-only')}>{label}</span>
                </button>
              </li>
            )
          })}
      </ul>
    </nav>
  )

  const footer = (
    <div
      className={cn(
        'mt-auto flex shrink-0 justify-start pt-6',
        collapsed && 'lg:justify-center',
      )}
    >
      <div
        className={cn(
          'relative h-10 w-36 overflow-hidden',
          collapsed && 'lg:hidden',
        )}
      >
        <img
          src={growduLogo}
          alt="GrowDu"
          width={5000}
          height={5000}
          className="pointer-events-none absolute top-1/2 h-auto w-full -translate-y-1/2 select-none"
          draggable={false}
        />
      </div>
      {collapsed ? (
        <img
          src={growduMark}
          alt="GrowDu"
          className="hidden h-10 w-10 object-contain lg:block"
        />
      ) : null}
    </div>
  )

  return (
    <>
      <div className="flex items-center gap-2.5 border-b border-border bg-card p-5 lg:hidden">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="-ml-3 h-11 w-11 shrink-0"
          aria-label="Buka menu navigasi"
          aria-haspopup="dialog"
          aria-expanded={isMenuOpen}
          aria-controls={isMenuOpen ? dialogId : undefined}
          onClick={() => setIsMenuOpen(true)}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Button>
        {tenantInfo}
        {mobileAccountMenu ? (
          <div className="shrink-0">{mobileAccountMenu}</div>
        ) : null}
      </div>

      <aside
        id={id}
        className={cn(
          'hidden shrink-0 flex-col border-r border-border bg-card px-2.5 py-4 lg:flex lg:min-h-screen lg:w-[264px]',
          collapsed && 'lg:w-20 lg:px-3',
          className,
        )}
      >
        <div
          className={cn(
            'flex shrink-0 items-center gap-2.5',
            collapsed && 'lg:justify-center',
          )}
        >
          {tenantLogo}
          {tenantInfo}
        </div>
        <div className="mt-4 shrink-0">{renderNavigation('desktop')}</div>
        {footer}
      </aside>

      {isMenuOpen ? (
        <Dialog
          id={dialogId}
          title={tenantName}
          description={roleLabel}
          placement="left"
          headerLeading={
            <div className="shrink-0 self-start">{tenantLogo}</div>
          }
          showCloseButton={false}
          className="sidebar-client-drawer"
          onDismiss={() => setIsMenuOpen(false)}
        >
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 pb-5 sm:px-6 sm:pb-6">
            {renderNavigation('mobile')}
            {footer}
          </div>
        </Dialog>
      ) : null}
    </>
  )
}

function getInitials(value: string) {
  const initials = value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toLocaleUpperCase('id-ID')

  return initials || 'GD'
}

function getRoleLabel(role: string | null | undefined) {
  switch (role) {
    case 'owner':
      return 'Owner'
    case 'operator':
      return 'Operator'
    case 'tutor':
      return 'Tutor'
    case 'parent':
      return 'Orang Tua'
    default:
      return 'Pengguna'
  }
}
