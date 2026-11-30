import type { ComponentProps } from 'react'
import { ReportPanel } from './ReportShared'
import { ReportStudentNotes } from './ReportStudentNotes'

export function ReportStudentNotesScreen(
  props: ComponentProps<typeof ReportStudentNotes>,
) {
  return (
    <ReportPanel
      title="Catatan per siswa"
      description="Opsional. Catatan khusus hanya disertakan pada PDF siswa yang dituju. Anda dapat langsung menyimpan draft atau menerbitkan laporan tanpa menambahkan catatan."
    >
      <ReportStudentNotes {...props} />
    </ReportPanel>
  )
}
