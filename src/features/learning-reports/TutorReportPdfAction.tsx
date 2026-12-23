import { useId, useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogButton,
  DialogFooter,
} from '@/components/ui/dialog'
import { Select } from '@/components/ui/select'
import { usePdfPreview } from '@/hooks/use-pdf-preview'
import { getReportPdf, type ReportGroupDetail, type ReportStudent } from './api'
import { monthLabel, publishedReportStudents, reportError } from './format'

export function TutorReportPdfAction({ group }: { group: ReportGroupDetail }) {
  const [open, setOpen] = useState(false)
  const students = publishedReportStudents(group)
  if (!students.length) return null

  return (
    <div className="flex justify-end">
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Download size={15} aria-hidden="true" />
        Unduh PDF
      </Button>
      {open ? (
        <TutorReportPdfDialog
          group={group}
          students={students}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </div>
  )
}

function TutorReportPdfDialog({
  group,
  students,
  onClose,
}: {
  group: ReportGroupDetail
  students: ReportStudent[]
  onClose: () => void
}) {
  const [studentId, setStudentId] = useState('')
  const fieldId = useId()
  const student = students.find((item) => item.id === studentId)
  const preview = usePdfPreview({
    load: () => getReportPdf(group.id, group.period, studentId),
    title: `Laporan ${student?.name ?? group.name} · ${monthLabel(group.period)}`,
    errorMessage: reportError,
  })

  return (
    <Dialog
      title="Unduh PDF laporan"
      className="w-full max-w-[var(--width-tutor-report)]"
      initialFocusSelector="[data-report-pdf-student]"
      isPending={preview.isPending}
      onDismiss={onClose}
    >
      <DialogBody>
        <div className="grid gap-2">
          <label htmlFor={fieldId} className="text-sm font-medium">
            Pilih siswa
          </label>
          <Select
            id={fieldId}
            data-report-pdf-student
            value={studentId}
            disabled={preview.isPending}
            onChange={(event) => setStudentId(event.target.value)}
          >
            <option value="">Pilih siswa...</option>
            {students.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.school} · {item.educationLevel}
              </option>
            ))}
          </Select>
        </div>
        {preview.error ? (
          <p role="alert" className="text-sm text-destructive">
            {preview.error}
          </p>
        ) : null}
      </DialogBody>
      <DialogFooter>
        <DialogButton
          variant="outline"
          disabled={preview.isPending}
          onClick={onClose}
        >
          Tutup
        </DialogButton>
        <DialogButton
          disabled={!student || preview.isPending}
          onClick={preview.open}
        >
          {preview.isPending ? 'Menyiapkan PDF...' : 'Unduh PDF'}
        </DialogButton>
      </DialogFooter>
    </Dialog>
  )
}
