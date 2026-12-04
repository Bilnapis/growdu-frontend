import { useParams } from 'react-router-dom'
import { TutorPageHeader } from '@/components/TutorPageHeader'
import { PayrollDetailView } from './PayrollDetailView'

export function TutorPayrollDetailPage() {
  const { id = '' } = useParams()
  return (
    <main className="min-h-dvh bg-background pb-6 text-foreground">
      <div className="mx-auto w-full max-w-[390px]">
        <TutorPageHeader
          title="Detail Slip Gaji"
          backTo="/tutor/payroll"
          backLabel="Kembali ke daftar slip gaji"
        />
        <div className="payroll p-4">
          <PayrollDetailView id={id} tutor />
        </div>
      </div>
    </main>
  )
}
