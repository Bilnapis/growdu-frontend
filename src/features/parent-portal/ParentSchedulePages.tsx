import { ParentSessionDetail as ParentSessionDetailContent } from './ParentSessionDetail'
import {
  BookOpen,
  CalendarDays,
  DoorOpen,
  UsersRound,
  GraduationCap,
} from 'lucide-react'
import { ScheduleCard } from '@/features/class-sessions/components/ScheduleCard'
import { useParentFilters } from './use-parent-filters'
import { Link, useParams } from 'react-router-dom'
import { billingToday } from '@/features/invoices/invoice-format'
import { getStoredAuthUser } from '@/lib/auth-session'
import { parentMenus } from './navigation'
import {
  useParentResource,
  type Page,
  type ParentSession,
  type ParentSessionDetail,
} from './api'
import { ParentPagination, ParentQueryState } from './ParentShared'
import { PushNotificationCard } from '@/features/notifications/PushNotificationCard'

function SessionCard({
  session,
  action,
}: {
  session: ParentSession
  action?: { to: string; label: string }
}) {
  return (
    <ScheduleCard
      session={session}
      items={[
        {
          icon: CalendarDays,
          label: 'Waktu',
          value: `${session.startTime.slice(0, 5)} – ${session.endTime.slice(0, 5)} WIB`,
        },
        {
          icon: DoorOpen,
          label: 'Ruang',
          value: session.roomName ?? 'Belum ditentukan',
        },
        {
          icon: UsersRound,
          label: 'Anak',
          value: session.children.map((c) => c.name).join(', '),
        },
        {
          icon: GraduationCap,
          label: 'Tentor',
          value: session.tutorName,
        },
        {
          icon: BookOpen,
          label: 'Mata Pelajaran',
          value: session.subject || 'Belum ditentukan',
        },
      ]}
      action={action}
    />
  )
}

export function ParentDashboardPage() {
  const today = billingToday()
  const user = getStoredAuthUser()
  const sessions = useParentResource<Page<ParentSession>>('sessions', {
    from: today,
    to: today,
    limit: 5,
  })
  return (
    <>
      <div>
        <h1 className="text-lg font-bold">
          Halo, {user?.profileName || 'Orang tua'}!
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Pantau jadwal, tagihan, dan perkembangan belajar anak.
        </p>
      </div>
      <PushNotificationCard setup />
      <section aria-labelledby="parent-menu-title">
        <h2 id="parent-menu-title" className="mb-3 font-bold">
          Menu
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {parentMenus.map(({ label, to, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-full border bg-card p-3 text-center text-xs font-bold shadow-sm focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Icon className="text-primary-text" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </div>
      </section>
      <section aria-labelledby="parent-today-title">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="parent-today-title" className="font-bold">
            Jadwal hari ini
          </h2>
          <Link
            to="/parent/sessions"
            className="py-2 text-xs font-semibold text-primary-text"
          >
            Lihat semua
          </Link>
        </div>
        <ParentQueryState
          pending={sessions.isPending}
          error={sessions.error}
          retry={() => void sessions.refetch()}
          empty={sessions.data?.data.length === 0}
        >
          <div className="space-y-3">
            {sessions.data?.data.map((s) => (
              <SessionCard
                key={s.id}
                session={s}
                action={{
                  to: `/parent/sessions/${s.id}`,
                  label: 'Lihat Jadwal',
                }}
              />
            ))}
          </div>
        </ParentQueryState>
      </section>
    </>
  )
}

export function ParentSchedulePage() {
  const { params, page } = useParentFilters()
  const from = params.get('from') ?? billingToday()
  const to = params.get('to') ?? ''
  const query = useParentResource<Page<ParentSession>>('sessions', {
    page,
    limit: 20,
    studentId: params.get('studentId') ?? '',
    from,
    to,
  })
  return (
    <>
      <ParentQueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
        empty={query.data?.data.length === 0}
      >
        <div className="space-y-3">
          {query.data?.data.map((s) => (
            <SessionCard
              key={s.id}
              session={s}
              action={{ to: `/parent/sessions/${s.id}`, label: 'Lihat Jadwal' }}
            />
          ))}
        </div>
        <ParentPagination page={query.data} />
      </ParentQueryState>
    </>
  )
}

export function ParentSessionDetailPage() {
  const { id = '' } = useParams()
  const query = useParentResource<ParentSessionDetail>(
    `sessions/${encodeURIComponent(id)}`,
    {},
    Boolean(id),
  )
  const session = query.data
  return (
    <>
      <ParentQueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      >
        {session ? (
          <ParentSessionDetailContent key={session.id} session={session} />
        ) : null}
      </ParentQueryState>
    </>
  )
}
