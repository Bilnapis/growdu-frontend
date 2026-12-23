import { useState, type ReactNode } from 'react'
import { DetailField, DetailSection } from '@/components/ui/detail-card'
import { Select } from '@/components/ui/select'
import type { ReportContribution, ReportGroupDetail } from './api'
import { dateLabel, monthLabel, publishedReportStudents } from './format'
import {
  ReportContributionCard,
  ReportDetailSummary,
  ReportPublishedFields,
  ReportStudentNotes,
} from './ReportDetailSections'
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
  const students = layout === 'admin' ? publishedReportStudents(group) : []
  const adminNotes =
    layout === 'admin'
      ? group.contributions.flatMap((contribution) =>
          publishedStudentNotes(contribution).map((note) => ({
            ...note,
            tutorId: contribution.tutorId,
            tutorName:
              contribution.published?.snapshot?.tutorName ??
              contribution.tutorName,
          })),
        )
      : []
  return (
    <>
      {layout === 'tutor' ? (
        <>
          <ReportDetailSummary name={group.name} status={group.status} />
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
              <ReportContributionCard
                key={contribution.tutorId}
                tutorName={
                  contribution.published?.snapshot?.tutorName ??
                  contribution.tutorName
                }
                subject={
                  contribution.published?.snapshot?.subject ??
                  contribution.live?.subject
                }
                sessions={contribution.attendance.sessions}
                status={
                  contribution.published
                    ? 'published'
                    : contribution.draft
                      ? 'draft'
                      : 'unfilled'
                }
              >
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
                    {layout === 'admin' ? (
                      <p className="lr-help">
                        Versi {contribution.published.number} · Diterbitkan{' '}
                        {contribution.published.publishedAt
                          ? dateLabel(contribution.published.publishedAt)
                          : ''}
                      </p>
                    ) : null}
                    <ReportPublishedFields
                      content={contribution.published.content}
                    />
                    {layout === 'tutor' ? (
                      <ReportStudentNotes
                        notes={publishedStudentNotes(contribution)}
                        description="Catatan hanya disertakan pada PDF siswa yang bersangkutan."
                      />
                    ) : null}
                  </>
                ) : null}
                {renderActions(contribution)}
                {layout === 'admin' && contribution.history.length ? (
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
              </ReportContributionCard>
            ))}
          </div>
          {!group.contributions.length ? (
            <p>Belum ada sesi atau laporan pada periode ini.</p>
          ) : null}
        </Panel>
        <aside className="lr-sidebar">
          {layout === 'admin' ? (
            <Panel
              title="Catatan per siswa"
              description="Catatan hanya disertakan pada PDF siswa yang bersangkutan."
            >
              {adminNotes.length ? (
                adminNotes.map((note) => (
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
          ) : null}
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
                <ReportPdfButton
                  groupId={groupId}
                  period={period}
                  studentId={studentId}
                />
              ) : null}
            </Panel>
          ) : null}
          {group.contributions
            .filter((c) => c.canEdit)
            .map((c) => (
              <Panel
                key={c.tutorId}
                title={'Presensi · Tentor' + c.tutorName}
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

function publishedStudentNotes({ published }: ReportContribution) {
  const students = published?.snapshot?.sessions.flatMap(
    (session) => session.students,
  )

  return (
    published?.notes.map((note) => ({
      ...note,
      studentName:
        students?.find((student) => student.id === note.studentId)?.name ??
        'Siswa',
    })) ?? []
  )
}
