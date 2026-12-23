import { useParams, useSearchParams } from 'react-router-dom'
import { useReportGroup } from './hooks'
import { validPeriod } from './format'
import { TutorReportLayout } from './TutorReportLayout'
import { ReportDetailContent } from './ReportDetailContent'
import { ReportDraftActions } from './ReportDraftActions'
import { ReportError, ReportLoading } from './ReportShared'
import { TutorReportPdfAction } from './TutorReportPdfAction'

export function TutorReportDetailPage() {
  const { groupId = '' } = useParams()
  const [params] = useSearchParams()
  const period = validPeriod(params.get('period'))
  const query = useReportGroup(groupId, period)
  return (
    <TutorReportLayout
      title="Detail Laporan Kelompok"
      className="lr-mobile-detail"
      backTo={'/tutor/reports?period=' + period}
    >
      {query.isPending ? (
        <ReportLoading />
      ) : query.isError ? (
        <ReportError error={query.error} retry={() => void query.refetch()} />
      ) : (
        <>
          <TutorReportPdfAction
            key={`${groupId}:${period}`}
            group={query.data}
          />
          <ReportDetailContent
            group={query.data}
            layout="tutor"
            renderActions={(contribution) => (
              <ReportDraftActions
                group={query.data}
                contribution={contribution}
                basePath="/tutor/reports"
              />
            )}
          />
        </>
      )}
    </TutorReportLayout>
  )
}
