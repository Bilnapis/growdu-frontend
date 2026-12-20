import { sessionDateLabel } from '@/features/class-sessions/api'
import type { ParentSessionDetail as Session } from './api'

const attendance = {
  present: {
    label: 'Hadir',
    style: 'bg-[var(--color-success-bg)] text-[var(--color-success)]',
  },
  excused: {
    label: 'Izin',
    style: 'bg-[var(--color-info-bg)] text-[var(--color-info-text)]',
  },
  sick: {
    label: 'Sakit',
    style: 'bg-[var(--color-warning-bg)] text-[var(--color-warning)]',
  },
  absent: {
    label: 'Alpa',
    style: 'bg-[var(--color-danger-bg)] text-[var(--color-danger)]',
  },
}
const sessionStatuses = {
  scheduled: {
    label: 'Terjadwal',
    style: 'bg-[var(--color-info-bg)] text-[var(--color-info-text)]',
  },
  completed: {
    label: 'Selesai',
    style: 'bg-[var(--color-success-bg)] text-[var(--color-success)]',
  },
  cancelled: {
    label: 'Dibatalkan',
    style: 'bg-[var(--color-danger-bg)] text-[var(--color-danger)]',
  },
}

function AttendanceBadge({ status }: { status: string | null }) {
  const item = Object.entries(attendance).find(([key]) => key === status)?.[1]
  return (
    <span
      className={`inline-flex shrink-0 rounded-md px-2 py-1 text-[10px] font-bold ${item?.style ?? 'bg-muted text-muted-foreground'}`}
    >
      {item?.label ?? 'Belum diisi'}
    </span>
  )
}

export function ParentSessionDetail({ session }: { session: Session }) {
  const status = sessionStatuses[session.status]
  const [startHour, startMinute] = session.startTime.split(':').map(Number)
  const [endHour, endMinute] = session.endTime.split(':').map(Number)
  const duration = Math.max(
    0,
    endHour * 60 + endMinute - startHour * 60 - startMinute,
  )

  return (
    <div className="w-full min-w-0">
      <div className="flex items-start justify-between gap-2">
        <h2 className="min-w-0 break-words text-lg font-bold tracking-tight">
          {session.studyGroupName}
        </h2>
        <span
          className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-bold ${status.style}`}
        >
          {status.label}
        </span>
      </div>
      <div className="mt-[18px] grid min-w-0 gap-4">
        <section className="rounded-lg border bg-card p-5">
          <h2 className="text-[15px] font-bold leading-6">
            Informasi Sesi Pertemuan
          </h2>
          <dl className="mt-3.5 grid gap-y-4">
            {[
              ['Tentor Pengajar', session.tutorName],
              ['Mata Pelajaran', session.subject || 'Belum ditentukan'],
              ['Ruangan', session.roomName || 'Belum ada ruangan'],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-[11px] font-medium text-muted-foreground">
                  {label}
                </dt>
                <dd className="mt-0.5 break-words text-[13px] font-semibold">
                  {value}
                </dd>
              </div>
            ))}
            <div>
              <dt className="text-[11px] font-medium text-muted-foreground">
                Waktu &amp; Durasi
              </dt>
              <dd className="mt-0.5 text-[13px] font-bold">
                {sessionDateLabel(session.sessionDate)}, {session.startTime}–
                {session.endTime} WIB ({duration} menit)
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-lg border bg-card p-[18px]">
          <h2 className="text-[15px] font-bold leading-6">
            Materi &amp; Catatan Sesi Pertemuan
          </h2>
          <dl className="mt-2 space-y-2">
            <div>
              <dt className="text-xs font-bold">Topik</dt>
              <dd className="mt-1.5 whitespace-pre-wrap break-words rounded-md border px-3 py-2.5 text-xs leading-5">
                {session.topic || (
                  <span className="text-muted-foreground">
                    Materi belum diisi oleh tentor.
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold">Catatan</dt>
              <dd className="mt-1.5 min-h-[62px] whitespace-pre-wrap break-words rounded-md border px-3 py-2.5 text-xs leading-5">
                {session.tutorNote || (
                  <span className="text-muted-foreground">
                    Catatan belum diisi oleh tentor.
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </section>

        <section className="overflow-hidden rounded-lg border bg-card">
          <div className="flex flex-wrap items-center gap-2 border-b px-5 py-4">
            <h2 className="text-[15px] font-bold leading-6">
              Data Presensi Anak
            </h2>
          </div>
          <div className="space-y-2 px-5 py-3">
            {session.children.length ? (
              session.children.map((child) => (
                <article key={child.id} className="rounded-lg border p-3">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="min-w-0 break-words text-sm font-bold">
                      {child.name}
                    </h3>
                    <AttendanceBadge status={child.attendance} />
                  </div>
                </article>
              ))
            ) : (
              <p
                className="py-6 text-center text-sm text-muted-foreground"
                role="status"
              >
                Belum ada data presensi anak.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
