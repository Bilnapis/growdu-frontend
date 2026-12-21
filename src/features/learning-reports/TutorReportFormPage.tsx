import { useParams, useSearchParams } from 'react-router-dom'
import { TutorReportLayout } from './TutorReportLayout'
import { ReportFormContent } from './ReportFormContent'
import { validPeriod } from './format'

const basePath = '/tutor/reports'

export function TutorReportFormPage() {
  const { groupId } = useParams()
  const [params, setParams] = useSearchParams()
  const period = validPeriod(params.get('period'))
  const step = params.get('step') === 'notes' ? 'notes' : 'group'
  function changeStep(nextStep: 'group' | 'notes') {
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (nextStep === 'notes') next.set('step', 'notes')
      else next.delete('step')
      return next
    })
  }
  return (
    <TutorReportLayout
      title={step === 'notes' ? 'Catatan per Siswa' : 'Isi Laporan Kelompok'}
      className="lr-form-content"
      {...(step === 'notes'
        ? {
            backLabel: 'Kembali ke evaluasi kelompok',
            onBack: () => changeStep('group'),
          }
        : {
            backLabel: groupId
              ? 'Kembali ke detail laporan kelompok'
              : 'Kembali ke daftar laporan',
            backTo: `${basePath}${groupId ? `/${groupId}` : ''}?period=${period}`,
          })}
    >
      <ReportFormContent
        basePath={basePath}
        attendancePlacement="top"
        flow={{ step, onContinue: () => changeStep('notes') }}
      />
    </TutorReportLayout>
  )
}
