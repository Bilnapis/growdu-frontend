import type { ReactNode } from 'react'
import { DetailCard } from '@/components/ui/detail-card'
import type { ReportContent, ReportNote, ReportStatus } from './api'
import { ReportBadge } from './ReportShared'

export function ReportDetailSummary({
  name,
  status,
}: {
  name: string
  status: ReportStatus
}) {
  return (
    <DetailCard className="lr-detail-summary flex flex-wrap items-center justify-between gap-2">
      <h2 className="min-w-0 text-base font-bold tracking-tight">{name}</h2>
      <ReportBadge status={status} />
    </DetailCard>
  )
}

export function ReportContributionCard({
  tutorName,
  subject,
  sessions,
  status,
  children,
}: {
  tutorName: string
  subject?: string
  sessions: number
  status: ReportStatus
  children: ReactNode
}) {
  return (
    <article className="lr-contribution">
      <div className="lr-row">
        <div>
          <h3>{tutorName}</h3>
          <p>
            {subject ? `${subject} · ` : ''}
            {sessions} pertemuan
          </p>
        </div>
        <ReportBadge status={status} />
      </div>
      {children}
    </article>
  )
}

export function ReportPublishedFields({ content }: { content: ReportContent }) {
  return [
    ['Materi pembelajaran', content.material],
    ['Perkembangan & penguasaan konsep', content.progress],
    ['Hal yang perlu ditingkatkan & tindak lanjut', content.followUp],
    ['Catatan untuk orang tua', content.parentNote],
  ].map(([label, value]) =>
    value ? (
      <div className="lr-readonly-field" key={label}>
        <h4>{label}</h4>
        <p>{value}</p>
      </div>
    ) : null,
  )
}

export function ReportStudentNotes({
  notes,
  description,
}: {
  notes: (ReportNote & { studentName: string })[]
  description?: string
}) {
  const help = notes.length
    ? description
    : 'Belum ada catatan khusus yang diterbitkan.'

  return (
    <section className="lr-student-notes">
      <header>
        <h4>Catatan per siswa</h4>
        {help ? <p className="lr-help">{help}</p> : null}
      </header>
      {notes.map((note) => (
        <article className="lr-note-card" key={note.studentId}>
          <h5 className="font-semibold">{note.studentName}</h5>
          <p>{note.note}</p>
        </article>
      ))}
    </section>
  )
}
