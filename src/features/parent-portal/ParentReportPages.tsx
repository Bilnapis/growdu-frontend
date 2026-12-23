import { UserRound, UsersRound } from 'lucide-react'
import { DetailField, DetailSection } from '@/components/ui/detail-card'
import { getParentReportPeriod } from './parent-format'
import { useParentFilters } from './use-parent-filters'
import { useParams } from 'react-router-dom'
import { billingToday, periodLabel } from '@/features/invoices/invoice-format'
import { monthLabel } from '@/features/learning-reports/format'
import {
  ReportContributionCard,
  ReportDetailSummary,
  ReportPublishedFields,
  ReportStudentNotes,
} from '@/features/learning-reports/ReportDetailSections'
import { ReportListCard } from '@/features/learning-reports/ReportListCard'
import { AttendanceSummary } from '@/features/learning-reports/ReportShared'
import {
  useParentResource,
  type Page,
  type ParentReport,
  type ParentReportDetail,
} from './api'
import {
  ParentPdfPreviewButton,
  ParentPagination,
  ParentQueryState,
} from './ParentShared'

export function ParentReportsPage() {
  const { params, page } = useParentFilters()
  const period = getParentReportPeriod(params.get('period'))
  const listSearch = params.toString()
  const query = useParentResource<Page<ParentReport>>('reports', {
    period,
    studentId: params.get('studentId') ?? '',
    page,
    limit: 20,
  })
  return (
    <ParentQueryState
      pending={query.isPending}
      error={query.error}
      retry={() => void query.refetch()}
      empty={query.data?.data.length === 0}
    >
      <div className="grid gap-[18px]">
        {query.data?.data.map((report) => (
          <ReportListCard
            key={`${report.studentId}-${report.groupId}-${report.period}`}
            title={report.groupName}
            period={report.period}
            status={report.status}
            fields={[
              { icon: UserRound, label: 'Anak', value: report.studentName },
              {
                icon: UsersRound,
                label: 'Progres penerbitan',
                value: `${report.published}/${report.required} tentor`,
              },
            ]}
            to={`/parent/reports/${report.studentId}/${report.groupId}?period=${report.period}`}
            state={listSearch ? `?${listSearch}` : ''}
            detailLabel={`${report.groupName}, ${report.studentName}, ${periodLabel(report.period)}`}
          />
        ))}
      </div>
      <ParentPagination page={query.data} />
    </ParentQueryState>
  )
}

export function ParentReportDetailPage() {
  const { studentId = '', groupId = '' } = useParams()
  const { params } = useParentFilters()
  const period =
    getParentReportPeriod(params.get('period')) ?? billingToday().slice(0, 7)
  const path = `students/${encodeURIComponent(studentId)}/reports/${encodeURIComponent(groupId)}`
  const query = useParentResource<ParentReportDetail>(
    path,
    { period },
    Boolean(studentId && groupId),
  )
  const report = query.data
  return (
    <ParentQueryState
      pending={query.isPending}
      error={query.error}
      retry={() => void query.refetch()}
    >
      {report ? (
        <ParentReportDetailContent
          report={report}
          pdfPath={`/parents/me/${path}/pdf?period=${period}`}
        />
      ) : null}
    </ParentQueryState>
  )
}

function ParentReportDetailContent({
  report,
  pdfPath,
}: {
  report: ParentReportDetail
  pdfPath: string
}) {
  const tutorNames = report.contributions
    .map(({ published }) => published.snapshot?.tutorName)
    .filter(Boolean)
    .join(', ')

  return (
    <div className="learning-reports lr-mobile-detail">
      <ParentPdfPreviewButton
        key={pdfPath}
        path={pdfPath}
        title={`Laporan ${report.studentName} · ${monthLabel(report.period)}`}
      />
      <ReportDetailSummary name={report.groupName} status={report.status} />
      <DetailSection title="Informasi Laporan Kelompok">
        <dl className="grid gap-y-4">
          <DetailField label="Periode laporan">
            {monthLabel(report.period)}
          </DetailField>
          <DetailField label="Anak">{report.studentName}</DetailField>
          <DetailField label="Tentor">
            {tutorNames || 'Belum ada tentor'}
          </DetailField>
          <DetailField label="Progres penerbitan">
            {report.published}/{report.required} tentor terbit
          </DetailField>
        </dl>
      </DetailSection>
      <DetailSection
        title="Laporan Perkembangan per Tentor"
        description="Materi, capaian, dan tindak lanjut yang diisi oleh masing-masing tentor."
      >
        <div className="lr-contributions">
          {report.contributions.map(({ tutorId, published, attendance }) => (
            <ReportContributionCard
              key={tutorId}
              tutorName={published.snapshot?.tutorName ?? 'Tentor'}
              subject={published.snapshot?.subject}
              sessions={attendance.sessions}
              status="published"
            >
              <ReportPublishedFields content={published.content} />
              <ReportStudentNotes
                notes={published.notes.map((note) => ({
                  ...note,
                  studentName: report.studentName,
                }))}
              />
            </ReportContributionCard>
          ))}
        </div>
      </DetailSection>
      {report.contributions.map(({ tutorId, published, attendance }) => (
        <DetailSection
          key={tutorId}
          title={`Presensi · Tentor ${published.snapshot?.tutorName ?? 'Tentor'}`}
        >
          <AttendanceSummary value={attendance} showRecordDetails={false} />
        </DetailSection>
      ))}
    </div>
  )
}
