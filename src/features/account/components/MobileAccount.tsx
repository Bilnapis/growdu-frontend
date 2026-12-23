import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  ChevronRight,
  LockKeyhole,
  LogOut,
  UserRoundPen,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { clearAuthSession } from '@/lib/auth-session'
import { clearSelectedTenant } from '@/lib/tenant-session'
import { logout } from '@/services/auth.service'
import { PwaInstallCard } from '@/features/pwa/PwaInstallCard'

import { TutorPageHeader } from '@/components/TutorPageHeader'

type AccountMenuItem = {
  label: string
  description: string
  icon: LucideIcon
  to: string
}

type MobileAccountProps = {
  name: string
  roleLabel: string
  dashboardPath: string
  profilePath: string
  secondaryAction: AccountMenuItem
  notificationSettings?: ReactNode
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}

export function MobileAccount({
  name,
  roleLabel,
  dashboardPath,
  profilePath,
  secondaryAction,
  notificationSettings,
}: MobileAccountProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const logoutMutation = useMutation({
    mutationFn: logout,
    onSettled: () => {
      clearAuthSession()
      clearSelectedTenant()
      queryClient.clear()
      void navigate('/login', { replace: true })
    },
  })
  const accountMenuItems = [
    {
      label: 'Ubah Data Diri',
      description: 'Perbarui nama dan informasi kontak',
      icon: UserRoundPen,
      to: `${profilePath}/edit`,
    },
    secondaryAction,
    {
      label: 'Ubah Kata Sandi',
      description: 'Amankan akun Anda dengan kata sandi baru',
      icon: LockKeyhole,
      to: `${profilePath}/password`,
    },
  ]
  return (
    <main className="mx-auto min-h-dvh w-full max-w-[390px] bg-background pb-6 text-foreground">
      <TutorPageHeader title="Profil" backTo={dashboardPath} />

      <div className="px-4 py-5">
        <section
          className="flex items-center gap-3 rounded-[10px] border bg-card p-4"
          aria-label="Identitas akun"
        >
          <div
            className="grid h-[54px] w-[54px] shrink-0 place-items-center rounded-full bg-primary text-[17px] font-bold text-primary-foreground"
            aria-hidden="true"
          >
            {getInitials(name)}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold">{name}</h2>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              {roleLabel}
            </p>
          </div>
        </section>

        <section className="mt-5" aria-labelledby="account-settings-title">
          <h2
            id="account-settings-title"
            className="text-[11px] font-bold tracking-[0.6px] text-muted-foreground"
          >
            PENGATURAN AKUN
          </h2>
          <div className="mt-2 overflow-hidden rounded-[10px] border bg-card">
            {accountMenuItems.map(
              ({ label, description, icon: Icon, to }, index) => (
                <Link
                  key={label}
                  to={to}
                  className={`flex min-h-[66px] w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                    index < accountMenuItems.length - 1 ? 'border-b' : ''
                  }`}
                >
                  <Icon
                    className="h-[18px] w-[18px] shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-foreground">
                      {label}
                    </span>
                    <span className="mt-[3px] block text-[11px] text-muted-foreground">
                      {description}
                    </span>
                  </span>
                  <ChevronRight
                    className="h-[18px] w-[18px] shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Link>
              ),
            )}
          </div>
        </section>

        <section className="mt-5" aria-labelledby="system-settings-title">
          <h2
            id="system-settings-title"
            className="text-[11px] font-bold tracking-[0.6px] text-muted-foreground"
          >
            PENGATURAN SISTEM
          </h2>
          <div className="mt-2 overflow-hidden rounded-[10px] border bg-card">
            {notificationSettings ?? (
              <div className="flex min-h-[66px] items-center gap-3 px-3.5 py-3">
                <Bell
                  className="h-[18px] w-[18px] shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-sm font-semibold">
                    Notifikasi di perangkat ini
                  </h3>
                  <p className="mt-[3px] text-[11px] text-muted-foreground">
                    Belum tersedia untuk akun orang tua.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        <PwaInstallCard />

        <button
          type="button"
          onClick={() => logoutMutation.mutate()}
          disabled={logoutMutation.isPending}
          className="mt-5 flex h-12 w-full items-center justify-center gap-2.5 rounded-lg border border-[var(--color-danger)] bg-[var(--color-danger)] text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--color-danger)] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
        >
          <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
          {logoutMutation.isPending ? 'Keluar...' : 'Keluar'}
        </button>

        <p className="mt-5 text-center text-[11px] text-muted-foreground">
          GrowDu
        </p>
      </div>
    </main>
  )
}
