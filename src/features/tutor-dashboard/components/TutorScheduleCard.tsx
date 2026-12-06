import { CalendarDays, DoorOpen } from 'lucide-react'
import type { SessionListItem } from '@/features/class-sessions/api'
import { ScheduleCard } from '@/features/class-sessions/components/ScheduleCard'

export function TutorScheduleCard({ session }: { session: SessionListItem }) {
  const actionLabel =
    session.status === 'completed' ||
    session.status === 'cancelled' ||
    session.lockedAt
      ? 'Lihat Sesi'
      : 'Mulai Presensi'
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
          value: `${session.roomName ?? 'Belum ditentukan'} • ${session.studentCount} siswa`,
        },
      ]}
      action={{
        to: `/tutor/sessions/${session.id}/record?step=attendance`,
        label: actionLabel,
      }}
    />
  )
}
