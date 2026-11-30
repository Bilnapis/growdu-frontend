import { useParams, useSearchParams } from 'react-router-dom'
import { useReportGroup } from './hooks'
import { validPeriod } from './format'
import { TutorReportLayout } from './TutorReportLayout'
import { ReportDetailContent } from './ReportDetailContent'
import { ReportDraftActions } from './ReportDraftActions'
import { ReportError, ReportLoading, ReportPdfButton } from './ReportShared'

export function TutorReportDetailPage() {
  const { groupId = '' } = useParams()
  const [params] = useSearchParams()
  const period = validPeriod(params.get('period'))
  const query = useReportGroup(groupId, period)
  return (
    <TutorReportLayout
      title="Detail Laporan Kelompok"
      className="lr-detail"
      backTo={'/tutor/reports?period=' + period}
    >
      {query.isPending ? (
        <ReportLoading />
      ) : query.isError ? (
        <ReportError error={query.error} retry={() => void query.refetch()} />
      ) : (
        <>
          {query.data.published ? (
            <ReportPdfButton groupId={groupId} period={period} />
          ) : null}
          <ReportDetailContent
            group={query.data}
            renderActions={(contribution) =>
              contribution.canEdit ? (
                <div className="lr-actions">
                  <ReportDraftActions
                    group={query.data}
                    contribution={contribution}
                    basePath="/tutor/reports"
                  />
                </div>
              ) : null
            }
          />
        </>
      )}
    </TutorReportLayout>
  )
}
