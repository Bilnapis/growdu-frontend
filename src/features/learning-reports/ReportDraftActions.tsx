import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  createReport,
  type ReportContribution,
  type ReportGroupDetail,
} from './api'
import { useReportMutation } from './hooks'
import type { ReportBasePath } from './format'
import { ReportError } from './ReportShared'

function StartReportButton({
  group,
  contribution,
  basePath,
}: {
  group: ReportGroupDetail
  contribution: ReportContribution
  basePath: ReportBasePath
}) {
  const navigate = useNavigate()
  const mutation = useReportMutation(createReport)
  const isTutor = basePath === '/tutor/reports'
  return (
    <div>
      <Button
        className={isTutor ? 'mt-3 w-full' : undefined}
        disabled={mutation.isPending || !contribution.live?.sessions.length}
        onClick={() =>
          mutation.mutate(
            {
              studyGroupId: group.id,
              period: group.period,
              tutorId: contribution.tutorId,
            },
            {
              onSuccess: () => {
                void navigate(
                  basePath +
                    '/' +
                    group.id +
                    '/edit?period=' +
                    group.period +
                    '&tutor=' +
                    contribution.tutorId,
                )
              },
            },
          )
        }
      >
        {mutation.isPending ? 'Menyiapkan draft...' : 'Mulai draft'}
      </Button>
      {mutation.isError ? <ReportError error={mutation.error} /> : null}
    </div>
  )
}
export function ReportDraftActions({
  group,
  contribution,
  basePath,
}: {
  group: ReportGroupDetail
  contribution: ReportContribution
  basePath: ReportBasePath
}) {
  const isTutor = basePath === '/tutor/reports'
  const draftLabel = isTutor ? 'Isi Laporan' : 'Lanjutkan draft'
  if (!contribution.canEdit) return null
  if (contribution.draft)
    return (
      <Button
        asChild
        variant={isTutor ? 'default' : 'outline'}
        size="default"
        className={isTutor ? 'mt-3 w-full' : undefined}
      >
        <Link
          to={
            basePath +
            '/' +
            group.id +
            '/edit?period=' +
            group.period +
            '&tutor=' +
            contribution.tutorId
          }
        >
          {contribution.revising ? 'Isi revisi' : draftLabel}
        </Link>
      </Button>
    )
  return !contribution.published ? (
    <StartReportButton
      group={group}
      contribution={contribution}
      basePath={basePath}
    />
  ) : null
}
