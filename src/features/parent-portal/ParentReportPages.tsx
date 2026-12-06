import { getParentReportPeriod } from './parent-format'
import { useParentFilters } from './use-parent-filters'
import { Link, useParams } from 'react-router-dom'
import { periodLabel, timeLabel } from '@/features/invoices/invoice-format'
import {
  useParentResource,
  type Page,
  type ParentReport,
  type ParentReportDetail,
} from './api'
import {
  ParentDownload,
  ParentPagination,
  ParentPanel,
  ParentQueryState,
} from './ParentShared'

export function ParentReportsPage() {
  const { params, page } = useParentFilters()
  const period = getParentReportPeriod(params.get('period'))
  const query = useParentResource<Page<ParentReport>>('reports', {
    period,
    studentId: params.get('studentId') ?? '',
    page,
    limit: 20,
  })
  return (
    <>
      <p className="text-sm text-muted-foreground">
        Laporan muncul setelah tentor menerbitkannya. Setiap laporan hanya
        memuat presensi dan catatan individual anak terkait.
      </p>
      <ParentQueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
        empty={query.data?.data.length === 0}
      >
        <div className="space-y-3">
          {query.data?.data.map((r) => (
            <ParentPanel key={`${r.studentId}-${r.groupId}`}>
              <p className="text-xs font-bold text-primary-text">
                {r.studentName}
              </p>
              <Link
                to={`/parent/reports/${r.studentId}/${r.groupId}?period=${r.period}`}
                className="mt-2 block font-bold hover:underline"
              >
                {r.groupName}
              </Link>
              <p className="mt-1 text-sm text-muted-foreground">
                {periodLabel(r.period)}
              </p>
              <p className="mt-3 text-xs font-semibold">
                {r.status === 'published'
                  ? 'Terbit lengkap'
                  : 'Terbit sebagian'}{' '}
                · {r.published}/{r.required} tentor
              </p>
            </ParentPanel>
          ))}
        </div>
        <ParentPagination page={query.data} />
      </ParentQueryState>
    </>
  )
}

export function ParentReportDetailPage() {
  const { studentId = '', groupId = '' } = useParams()
  const { params } = useParentFilters()
  const period = getParentReportPeriod(params.get('period'))
  const path = `students/${encodeURIComponent(studentId)}/reports/${encodeURIComponent(groupId)}`
  const query = useParentResource<ParentReportDetail>(
    path,
    { period },
    Boolean(studentId && groupId),
  )
  const report = query.data
  return (
    <>
      <ParentQueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      >
        {report ? (
          <>
            <ParentPanel>
              <h2 className="text-lg font-bold">{report.studentName}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {report.groupName} · {periodLabel(report.period)}
              </p>
              <p className="my-3 text-sm font-semibold">
                {report.status === 'published'
                  ? 'Terbit lengkap'
                  : 'Terbit sebagian'}{' '}
                · {report.published}/{report.required} tentor
              </p>
              <ParentDownload
                path={`/parents/me/${path}/pdf?period=${period}`}
                filename={`laporan-${report.studentName}-${period}.pdf`}
              />
            </ParentPanel>
            {report.contributions.map(({ tutorId, published, attendance }) => (
              <ParentPanel key={tutorId} title={published.snapshot?.tutorName}>
                <p className="mb-4 text-xs text-muted-foreground">
                  {published.snapshot?.subject} · Versi {published.number}
                  {published.publishedAt
                    ? ` · Terbit ${timeLabel(published.publishedAt)}`
                    : ''}
                </p>
                <dl className="space-y-4">
                  {[
                    ['Materi pembelajaran', published.content.material],
                    [
                      'Perkembangan dan penguasaan konsep',
                      published.content.progress,
                    ],
                    [
                      'Peningkatan dan tindak lanjut',
                      published.content.followUp,
                    ],
                    ['Catatan untuk orang tua', published.content.parentNote],
                  ].map(([label, value]) =>
                    value ? (
                      <div key={label}>
                        <dt className="text-sm font-bold">{label}</dt>
                        <dd className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                          {value}
                        </dd>
                      </div>
                    ) : null,
                  )}
                </dl>
                {published.notes.map((note) => (
                  <div
                    key={note.studentId}
                    className="mt-4 rounded-lg bg-muted p-3"
                  >
                    <h3 className="text-sm font-bold">Catatan khusus anak</h3>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm">
                      {note.note}
                    </p>
                  </div>
                ))}
                <div className="mt-5 border-t pt-4">
                  <h3 className="text-sm font-bold">
                    Presensi · {attendance.sessions} pertemuan
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Hadir {attendance.present} · Izin {attendance.excused} ·
                    Sakit {attendance.sick} · Alpa {attendance.absent}
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    Kehadiran:{' '}
                    {attendance.percentage === null
                      ? 'Belum tersedia'
                      : `${attendance.percentage}%`}
                  </p>
                  {attendance.pending ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {attendance.pending} presensi belum dicatat.
                    </p>
                  ) : null}
                </div>
              </ParentPanel>
            ))}
          </>
        ) : null}
      </ParentQueryState>
    </>
  )
}
