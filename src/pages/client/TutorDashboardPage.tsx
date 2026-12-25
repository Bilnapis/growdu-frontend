import { CalendarDays, FileText, UsersRound, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MobileDashboardHeader } from '@/components/MobileDashboardHeader'
import { MobileDashboardMenu } from '@/components/MobileDashboardMenu'

import { TutorScheduleCard } from '@/features/tutor-dashboard/components/TutorScheduleCard'
import {
  sessionDateLabel,
  todayInJakarta,
  useSessions,
} from '@/features/class-sessions/api'
import { getStoredAuthUser } from '@/lib/auth-session'
import { DashboardAnnouncements } from '@/features/announcements/components/DashboardAnnouncements'

const quickActions = [
  {
    category: 'schedule',
    label: 'Jadwal',
    icon: CalendarDays,
    to: '/tutor/sessions',
  },
  {
    category: 'students',
    label: 'Siswa',
    icon: UsersRound,
    to: '/tutor/students',
  },
  {
    category: 'reports',
    label: 'Laporan',
    icon: FileText,
    to: '/tutor/reports',
  },
  {
    category: 'payroll',
    label: 'Slip Gaji',
    icon: Wallet,
    to: '/tutor/payroll',
  },
] as const

function getFirstName(name: string | null) {
  const firstName = name?.trim().split(/\s+/)[0]

  return firstName || 'Tentor'
}

export function TutorDashboardPage() {
  const user = getStoredAuthUser()
  const today = todayInJakarta()
  const schedulesQuery = useSessions({
    page: 1,
    limit: 100,
    from: today,
    to: today,
  })
  const greetingName = getFirstName(user?.profileName ?? null)

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[390px] bg-background pb-6 text-foreground">
      <MobileDashboardHeader audience="tutor" />
      <main>
        <div className="px-4 py-5">
          <h1 className="text-lg font-bold">Selamat pagi, {greetingName}!</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            <time dateTime={today}>{sessionDateLabel(today)}</time>
          </p>
        </div>

        <DashboardAnnouncements audience="tutor" className="px-4" />

        <div className="mt-[18px] px-4">
          <MobileDashboardMenu items={quickActions} />
        </div>

        <section
          className="mt-[18px] px-4"
          aria-labelledby="today-schedule-title"
          aria-busy={schedulesQuery.isPending}
        >
          <div className="flex items-center justify-between">
            <h2 id="today-schedule-title" className="text-[15px] font-bold">
              Jadwal Hari Ini
            </h2>
            <span className="text-[11px] font-semibold text-primary-text">
              <Link to="/tutor/sessions">Lihat semua</Link>
            </span>
          </div>

          {schedulesQuery.isPending ? (
            <div
              className="mt-3 h-40 animate-pulse rounded-xl bg-card"
              aria-label="Memuat jadwal"
            />
          ) : null}

          {schedulesQuery.isError ? (
            <p
              className="mt-3 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              role="alert"
            >
              Jadwal belum dapat dimuat. Silakan coba lagi.
            </p>
          ) : null}

          {!schedulesQuery.isPending &&
          !schedulesQuery.isError &&
          schedulesQuery.data?.data.length === 0 ? (
            <p className="mt-3 rounded-xl border bg-card p-4 text-sm text-muted-foreground">
              Belum ada jadwal mengajar untuk hari ini.
            </p>
          ) : null}

          <div className="mt-3 grid gap-3">
            {schedulesQuery.data?.data.map((schedule) => (
              <TutorScheduleCard key={schedule.id} session={schedule} />
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
