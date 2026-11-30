import { AdminReportBack, AdminReportLayout } from './AdminReportLayout'
import { ReportFormContent } from './ReportFormContent'

function renderHeading(title: string, period: string, description?: string) {
  return (
    <>
      <AdminReportBack period={period} />
      <header className="lr-heading">
        <div>
          <h1>{title}</h1>
          {description ? <p>{description}</p> : null}
        </div>
      </header>
    </>
  )
}

export function AdminReportFormPage() {
  return (
    <AdminReportLayout>
      <ReportFormContent basePath="/reports" renderHeading={renderHeading} />
    </AdminReportLayout>
  )
}
