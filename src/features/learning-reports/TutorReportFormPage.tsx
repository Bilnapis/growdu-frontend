import { useSearchParams } from 'react-router-dom'
import { TutorReportLayout } from './TutorReportLayout'
import { ReportFormContent } from './ReportFormContent'

export function TutorReportFormPage() {
  const [params, setParams] = useSearchParams()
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
        : {})}
    >
      <ReportFormContent
        basePath="/tutor/reports"
        attendancePlacement="top"
        flow={{ step, onContinue: () => changeStep('notes') }}
      />
    </TutorReportLayout>
  )
}
