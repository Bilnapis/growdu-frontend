import { useId } from 'react'
import { CheckCheck } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { AttendanceStatus, SessionStudent } from './api'

const statuses: {
  value: AttendanceStatus
  label: string
  selectedClassName: string
}[] = [
  {
    value: 'present',
    label: 'Hadir',
    selectedClassName:
      'border-[var(--color-success)] bg-[var(--color-success-bg)] text-[var(--color-success)]',
  },
  {
    value: 'excused',
    label: 'Izin',
    selectedClassName:
      'border-primary bg-[var(--color-primary-soft)] text-primary-text',
  },
  {
    value: 'sick',
    label: 'Sakit',
    selectedClassName:
      'border-[var(--color-warning)] bg-[var(--color-warning-bg)] text-[var(--color-warning)]',
  },
  {
    value: 'absent',
    label: 'Alpha',
    selectedClassName:
      'border-[var(--color-danger)] bg-[var(--color-danger-bg)] text-[var(--color-danger)]',
  },
]

export function SessionAttendanceFields({
  students,
  disabled,
  onChange,
  bulkActionSize = 'sm',
}: {
  students: SessionStudent[]
  disabled: boolean
  onChange: (students: SessionStudent[]) => void
  bulkActionSize?: 'sm' | 'lg'
}) {
  const groupId = useId()

  function update(
    studentId: string,
    changes: Partial<Pick<SessionStudent, 'status' | 'note'>>,
  ) {
    onChange(
      students.map((student) =>
        student.studentId === studentId ? { ...student, ...changes } : student,
      ),
    )
  }

  return (
    <div>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <p className="rounded-md px-2.5 py-1.5 text-xs font-extrabold leading-[1.3] text-muted-foreground">
          {students.length} siswa
        </p>
        <Button
          type="button"
          variant="outline"
          size={bulkActionSize}
          className={
            bulkActionSize === 'lg'
              ? 'text-[13px] font-semibold'
              : 'h-[34px] px-4 text-[13px] font-semibold'
          }
          disabled={disabled || !students.length}
          onClick={() =>
            onChange(
              students.map((student) => ({ ...student, status: 'present' })),
            )
          }
        >
          <CheckCheck size={16} aria-hidden="true" />
          Tandai Semua Hadir
        </Button>
      </div>
      {!students.length ? (
        <p role="status" className="text-sm text-muted-foreground">
          Belum ada siswa pada sesi ini. Hubungi admin.
        </p>
      ) : null}
      <div className="grid gap-2.5">
        {students.map((student) => (
          <article
            key={student.studentId}
            className="min-w-0 rounded-lg border bg-card p-3.5"
          >
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-soft text-[15px] font-extrabold text-primary-text"
              >
                {student.name.slice(0, 1)}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="break-words text-sm font-bold leading-[1.3]">
                  {student.name}
                </h3>
                <p className="mt-0.5 break-words text-xs font-medium leading-[1.3] text-muted-foreground">
                  {student.school} - {student.educationLevel}
                </p>
              </div>
            </div>
            <fieldset
              disabled={disabled}
              className="mt-3.5 grid grid-cols-4 gap-1.5 disabled:pointer-events-none disabled:opacity-60"
            >
              <legend className="sr-only">Presensi {student.name}</legend>
              {statuses.map((option) => (
                <label
                  key={option.value}
                  className={
                    'flex min-h-[26px] cursor-pointer items-center justify-center rounded-full border px-2 text-xs font-extrabold leading-[1.3] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 ' +
                    (student.status === option.value
                      ? option.selectedClassName
                      : 'border-input bg-card text-muted-foreground hover:bg-accent')
                  }
                >
                  <input
                    className="sr-only"
                    type="radio"
                    name={`${groupId}-status-${student.studentId}`}
                    value={option.value}
                    checked={student.status === option.value}
                    onChange={() =>
                      update(student.studentId, { status: option.value })
                    }
                  />
                  {option.label}
                </label>
              ))}
            </fieldset>
            {student.status && student.status !== 'present' ? (
              <label className="mt-3.5 block">
                <span className="sr-only">
                  Keterangan{' '}
                  {
                    statuses.find((option) => option.value === student.status)
                      ?.label
                  }{' '}
                  untuk {student.name}
                </span>
                <input
                  maxLength={1000}
                  disabled={disabled}
                  className="h-[38px] w-full rounded-md border bg-card px-2.5 text-[11px] text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={student.note ?? ''}
                  placeholder={`Tulis keterangan ${statuses.find((option) => option.value === student.status)?.label.toLowerCase()}...`}
                  onChange={(event) =>
                    update(student.studentId, { note: event.target.value })
                  }
                />
              </label>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  )
}
