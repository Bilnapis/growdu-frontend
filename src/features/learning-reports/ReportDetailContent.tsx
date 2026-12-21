import { useState, type ReactNode } from 'react'
import {
  DetailCard,
  DetailField,
  DetailSection,
} from '@/components/ui/detail-card'
import { Select } from '@/components/ui/select'
import type { ReportContribution, ReportGroupDetail } from './api'
import { dateLabel, monthLabel } from './format'
import {
  AttendanceSummary,
  ReportBadge,
  ReportPanel,
  ReportPdfButton,
} from './ReportShared'

export function ReportDetailContent({
  group,
  renderActions,
  layout = 'admin',
}: {
  group: ReportGroupDetail
  renderActions: (contribution: ReportContribution) => ReactNode
  layout?: 'admin' | 'tutor'
}) {
  const [studentId, setStudentId] = useState('')
  const groupId = group.id
  const period = group.period
  const Panel = layout === 'tutor' ? DetailSection : ReportPanel
  const tutorNames = group.contributions
    .map(
      (contribution) =>
        contribution.published?.snapshot?.tutorName ?? contribution.tutorName,
    )
    .join(', ')
  const sessionAndStudentCount = `${group.sessionCount} sesi · ${group.studentCount} siswa`
  const publicationCount = `${group.published}/${group.required} tentor terbit`
  const students = [
    ...new Map(
      group.contributions
        .flatMap(
          (c) =>
            c.published?.snapshot?.sessions.flatMap((s) => s.students) ?? [],
        )
        .map((student) => [student.id, student]),
    ).values(),
  ]
  const notes = group.contributions.flatMap(
    (c) =>
      c.published?.notes.map((note) => ({
        ...note,
        tutorId: c.tutorId,
        tutorName: c.published?.snapshot?.tutorName ?? c.tutorName,
        studentName:
          c.published?.snapshot?.sessions
            .flatMap((s) => s.students)
            .find((s) => s.id === note.studentId)?.name ?? 'Siswa',
      })) ?? [],
  )
  return (
    <>
      {layout === 'tutor' ? (
        <>
          <DetailCard className="lr-detail-summary flex flex-wrap items-center justify-between gap-2">
            <h2 className="min-w-0 text-base font-bold tracking-tight">
              {group.name}
            </h2>
            <ReportBadge status={group.status} />
          </DetailCard>
          <DetailSection title="Informasi Laporan Kelompok">
            <dl className="grid gap-y-4">
              <DetailField label="Periode laporan">
                {monthLabel(period)}
              </DetailField>
              <DetailField label="Jumlah sesi dan siswa">
                {sessionAndStudentCount}
              </DetailField>
              <DetailField label="Tentor">
                {tutorNames || 'Belum ada tentor'}
              </DetailField>
              <DetailField label="Progres penerbitan">
                {publicationCount}
              </DetailField>
            </dl>
            {group.published ? (
              <div className="mt-3.5">
                <ReportPdfButton groupId={groupId} period={period} />
              </div>
            ) : null}
          </DetailSection>
        </>
      ) : (
        <section className="lr-metadata">
          <div>
            <span>Kelompok Belajar</span>
            <strong>{group.name}</strong>
          </div>
          <div>
            <span>Periode</span>
            <strong>{monthLabel(period)}</strong>
          </div>
          <div>
            <span>Jumlah sesi dan siswa</span>
            <strong>{sessionAndStudentCount}</strong>
          </div>
          <div>
            <span>Tentor</span>
            <strong>{tutorNames || 'Belum ada tentor'}</strong>
          </div>
          <div>
            <span>Status</span>
            <ReportBadge status={group.status} />
            <small>{publicationCount}</small>
          </div>
        </section>
      )}
      <div className="lr-columns">
        <Panel
          title="Laporan Perkembangan per Tentor"
          description="Materi, capaian, dan tindak lanjut yang diisi oleh masing-masing tentor."
        >
          <div className="lr-contributions">
            {group.contributions.map((contribution) => (
              <article className="lr-contribution" key={contribution.tutorId}>
                <div className="lr-row">
                  <div>
                    <h3>
                      {contribution.published?.snapshot?.tutorName ??
                        contribution.tutorName}
                    </h3>
                    <p>
                      {contribution.published?.snapshot?.subject ??
                        contribution.live?.subject}{' '}
                      · {contribution.attendance.sessions} pertemuan
                    </p>
                  </div>
                  <ReportBadge
                    status={
                      contribution.published
                        ? 'published'
                        : contribution.draft
                          ? 'draft'
                          : 'unfilled'
                    }
                  />
                </div>
                {contribution.revising ? (
                  <p className="lr-notice">
                    Revisi berlangsung. Versi terbit sebelumnya tetap tersedia.
                  </p>
                ) : null}
                {contribution.sourceChanged ? (
                  <p className="lr-notice">
                    Data sesi atau identitas berubah setelah terbit. Admin dapat
                    membuka revisi untuk memperbarui laporan.
                  </p>
                ) : null}
                {contribution.published ? (
                  <>
                    <p className="lr-help">
                      Versi {contribution.published.number} · Diterbitkan{' '}
                      {contribution.published.publishedAt
                        ? dateLabel(contribution.published.publishedAt)
                        : ''}
                    </p>
                    {(
                      [
                        [
                          'Materi pembelajaran',
                          contribution.published.content.material,
                        ],
                        [
                          'Perkembangan & penguasaan konsep',
                          contribution.published.content.progress,
                        ],
                        [
                          'Hal yang perlu ditingkatkan & tindak lanjut',
                          contribution.published.content.followUp,
                        ],
                        [
                          'Catatan untuk orang tua',
                          contribution.published.content.parentNote,
                        ],
                      ] as const
                    )
                      .filter(([, value]) => value)
                      .map(([label, value]) => (
                        <div className="lr-readonly-field" key={label}>
                          <h4>{label}</h4>
                          <p>{value}</p>
                        </div>
                      ))}
                  </>
                ) : null}
                {renderActions(contribution)}
                {contribution.history.length ? (
                  <details className="lr-history">
                    <summary>
                      Riwayat laporan ({contribution.history.length} versi)
                    </summary>
                    {contribution.history.map((item) => (
                      <p key={item.number}>
                        Versi {item.number} ·{' '}
                        {item.publishedAt ? dateLabel(item.publishedAt) : ''}
                      </p>
                    ))}
                    {contribution.events
                      .filter((item) => item.reason)
                      .map((item, index) => (
                        <p key={index}>
                          Revisi {item.revision}: {item.reason}
                        </p>
                      ))}
                  </details>
                ) : null}
              </article>
            ))}
          </div>
          {!group.contributions.length ? (
            <p>Belum ada sesi atau laporan pada periode ini.</p>
          ) : null}
        </Panel>
        <aside className="lr-sidebar">
          <Panel
            title="Catatan per siswa"
            description="Catatan hanya disertakan pada PDF siswa yang bersangkutan."
          >
            {notes.length ? (
              notes.map((note) => (
                <article
                  className="lr-note-card"
                  key={note.tutorId + note.studentId}
                >
                  <h3>{note.studentName}</h3>
                  <p>{note.note}</p>
                  <small>Oleh {note.tutorName}</small>
                </article>
              ))
            ) : (
              <p className="lr-help">
                Belum ada catatan khusus yang diterbitkan.
              </p>
            )}
          </Panel>
          {students.length ? (
            <Panel
              title="PDF per siswa"
              description="Evaluasi umum, presensi, dan catatan khusus siswa terpilih."
            >
              <div className="lr-field">
                <label htmlFor="report-pdf-student">Pilih siswa</label>
                <Select
                  id="report-pdf-student"
                  value={studentId}
                  onChange={(event) => setStudentId(event.target.value)}
                >
                  <option value="">Pilih siswa...</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name} · {student.school} ·{' '}
                      {student.educationLevel}
                    </option>
                  ))}
                </Select>
              </div>
              {students.some((student) => student.id === studentId) ? (
                <div className={layout === 'tutor' ? 'mt-3.5' : undefined}>
                  <ReportPdfButton
                    groupId={groupId}
                    period={period}
                    studentId={studentId}
                  />
                </div>
              ) : null}
            </Panel>
          ) : null}
          {group.contributions
            .filter((c) => c.canEdit)
            .map((c) => (
              <Panel
                key={c.tutorId}
                title={'Presensi · ' + c.tutorName}
                description="Data sesi saat ini. PDF menggunakan presensi saat laporan diterbitkan."
              >
                <AttendanceSummary value={c.attendance} />
              </Panel>
            ))}
        </aside>
      </div>
    </>
  )
}
