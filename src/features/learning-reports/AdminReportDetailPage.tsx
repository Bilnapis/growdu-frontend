import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import type { ReportContribution } from './api'
import { useReportGroup } from './hooks'
import { validPeriod } from './format'
import { AdminReportBack, AdminReportLayout } from './AdminReportLayout'
import { ReportDetailContent } from './ReportDetailContent'
import { ReportDraftActions } from './ReportDraftActions'
import { ReportRevisionDialog } from './ReportRevisionDialog'
import { ReportError, ReportLoading, ReportPdfButton } from './ReportShared'

export function AdminReportDetailPage() {
  const { groupId = '' } = useParams()
  const [params] = useSearchParams()
  const period = validPeriod(params.get('period'))
  const query = useReportGroup(groupId, period)
  const [revision, setRevision] = useState<ReportContribution | null>(null)
  return (
    <AdminReportLayout className="lr-detail">
      {query.isPending ? (
        <ReportLoading />
      ) : query.isError ? (
        <ReportError error={query.error} retry={() => void query.refetch()} />
      ) : (
        <>
          <div>
            <AdminReportBack period={period} />
            <header className="lr-heading">
              <div>
                <h1>Detail Laporan Kelompok</h1>
                <p>
                  Laporan perkembangan dari setiap tentor untuk seluruh anggota
                  kelompok.
                </p>
              </div>
              {query.data.published ? (
                <ReportPdfButton groupId={groupId} period={period} />
              ) : null}
            </header>
          </div>
          <ReportDetailContent
            group={query.data}
            renderActions={(contribution) =>
              contribution.canEdit ? (
                <div className="lr-actions">
                  <ReportDraftActions
                    group={query.data}
                    contribution={contribution}
                    basePath="/reports"
                  />
                  {contribution.published && !contribution.revising ? (
                    <Button
                      variant="outline"
                      onClick={() => setRevision(contribution)}
                    >
                      Buka revisi
                    </Button>
                  ) : null}
                </div>
              ) : null
            }
          />
        </>
      )}
      {revision ? (
        <ReportRevisionDialog
          contribution={revision}
          onClose={() => setRevision(null)}
        />
      ) : null}
    </AdminReportLayout>
  )
}
