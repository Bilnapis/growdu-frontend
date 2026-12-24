import { useRef, useState, type FormEvent } from 'react'

import {
  Dialog,
  DialogBody,
  DialogButton,
  DialogFooter,
  DialogForm,
} from '@/components/ui/dialog'
import { ApiError } from '@/services/api-client'
import {
  useSaveSessionAttendance,
  type ClassSession,
  type SessionAttendance,
} from './api'
import { SessionAttendanceFields } from './SessionAttendanceFields'

export function SessionAttendanceDialog({
  session,
  onClose,
  onSaved,
}: {
  session: ClassSession
  onClose: () => void
  onSaved: () => void
}) {
  const [students, setStudents] = useState(session.students)
  const [version] = useState(session.version)
  const submitting = useRef(false)
  const mutation = useSaveSessionAttendance(session.id)
  const canEdit = !session.lockedAt && session.status !== 'cancelled'
  const complete =
    students.length > 0 && students.every((student) => student.status !== null)
  const conflict =
    mutation.error instanceof ApiError && mutation.error.status === 409

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canEdit || !complete || mutation.isPending || submitting.current)
      return
    const attendance: SessionAttendance['attendance'] = []
    for (const student of students) {
      if (!student.status) return
      attendance.push({
        studentId: student.studentId,
        status: student.status,
        note: student.note ?? '',
      })
    }
    submitting.current = true
    mutation.mutate(
      { version, attendance },
      {
        onSuccess: onSaved,
        onSettled: () => {
          submitting.current = false
        },
      },
    )
  }

  return (
    <Dialog
      title="Ubah Presensi Siswa"
      description="Perbarui kehadiran dan keterangan siswa pada sesi ini."
      size="medium"
      isPending={mutation.isPending}
      initialFocusSelector='input[type="radio"]:checked, input[type="radio"]'
      returnFocusSelector="#session-attendance-edit"
      onDismiss={onClose}
    >
      <DialogForm onSubmit={submit}>
        <DialogBody>
          <SessionAttendanceFields
            students={students}
            bulkActionSize="lg"
            disabled={mutation.isPending || !canEdit}
            onChange={setStudents}
          />
          {mutation.isError ? (
            <p role="alert" className="text-sm text-destructive">
              {conflict
                ? 'Sesi berubah, terkunci, atau dibatalkan. Muat ulang halaman sebelum menyimpan kembali.'
                : 'Presensi belum tersimpan. Silakan coba lagi.'}
            </p>
          ) : null}
        </DialogBody>
        <DialogFooter
          description={`${students.filter((student) => student.status !== null).length} dari ${students.length} siswa sudah diisi`}
        >
          <DialogButton
            variant="outline"
            disabled={mutation.isPending}
            onClick={onClose}
          >
            Batal
          </DialogButton>
          <DialogButton
            type="submit"
            disabled={mutation.isPending || !canEdit || !complete}
          >
            {mutation.isPending ? 'Menyimpan...' : 'Simpan'}
          </DialogButton>
        </DialogFooter>
      </DialogForm>
    </Dialog>
  )
}
