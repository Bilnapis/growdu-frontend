import { ParentSessionDetail as ParentSessionDetailContent } from './ParentSessionDetail'
import type { ComponentProps } from 'react'
import {
  BookOpen,
  CalendarDays,
  DoorOpen,
  UsersRound,
  GraduationCap,
} from 'lucide-react'
import { MobileDashboardMenu } from '@/components/MobileDashboardMenu'
import { isDate, sessionDateLabel } from '@/features/class-sessions/api'
import { ScheduleCard } from '@/features/class-sessions/components/ScheduleCard'
import { ScheduleDatePicker } from '@/features/class-sessions/components/ScheduleDatePicker'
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
  action?: ComponentProps<typeof ScheduleCard>['action']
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
          <time dateTime={today}>{sessionDateLabel(today)}</time>
        </p>
      </div>
      <PushNotificationCard setup />
      <MobileDashboardMenu items={parentMenus} />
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
  const { params, page, filter } = useParentFilters()
  const today = billingToday()
  const dateParam = params.get('date') ?? params.get('from')
  const selectedDate = isDate(dateParam) ? dateParam : today
  const listSearch = params.toString()
  const query = useParentResource<Page<ParentSession>>('sessions', {
    page,
    limit: 20,
    studentId: params.get('studentId') ?? '',
    from: selectedDate,
    to: selectedDate,
  })
  return (
    <>
      <ScheduleDatePicker
        selectedDate={selectedDate}
        today={today}
        onDateChange={(date) => filter('date', date)}
      />
      <section
        className="space-y-3"
        aria-label={`Jadwal ${sessionDateLabel(selectedDate)}`}
        aria-busy={query.isPending}
      >
        <ParentQueryState
          pending={query.isPending}
          error={query.error}
          retry={() => void query.refetch()}
        >
          {query.data?.data.length === 0 ? (
            <p
              className="rounded-xl border bg-card p-5 text-sm text-muted-foreground"
              role="status"
            >
              Tidak ada sesi belajar pada tanggal ini.
            </p>
          ) : null}
          {query.data?.data.map((s) => (
            <SessionCard
              key={s.id}
              session={s}
              action={{
                to: `/parent/sessions/${s.id}`,
                label: 'Lihat Jadwal',
                state: listSearch ? `?${listSearch}` : undefined,
              }}
            />
          ))}
          <ParentPagination page={query.data} />
        </ParentQueryState>
      </section>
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
