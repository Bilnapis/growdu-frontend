import { useState, type FormEvent } from 'react'
import { Funnel } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogForm,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { billingToday } from '@/features/invoices/invoice-format'
import { useParentChildren } from './api'
import { getParentReportPeriod } from './parent-format'

type FilterKind = 'schedule' | 'invoices' | 'reports'
const titles = {
  schedule: 'Jadwal Belajar',
  invoices: 'Invoice SPP',
  reports: 'Laporan',
}

const dateInputClassName =
  'relative mt-1 min-w-0 pr-10 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-3 [&::-webkit-calendar-picker-indicator]:top-1/2 [&::-webkit-calendar-picker-indicator]:-translate-y-1/2 [&::-webkit-calendar-picker-indicator]:cursor-pointer'

export function ParentFilters({ kind }: { kind: FilterKind }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        id={`parent-${kind}-filter`}
        type="button"
        variant="ghost"
        size="icon"
        className="h-11 w-11"
        aria-label={`Filter ${titles[kind]}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? `parent-${kind}-filter-dialog` : undefined}
        onClick={() => setOpen(true)}
      >
        <Funnel
          className="h-5 w-5"
          fill="currentColor"
          strokeWidth={0}
          aria-hidden="true"
        />
      </Button>
      {open ? (
        <FilterDialog kind={kind} onClose={() => setOpen(false)} />
      ) : null}
    </>
  )
}

function FilterDialog({
  kind,
  onClose,
}: {
  kind: FilterKind
  onClose: () => void
}) {
  const [params, setParams] = useSearchParams()
  const children = useParentChildren()
  const [studentId, setStudentId] = useState(params.get('studentId') ?? '')
  const [from, setFrom] = useState(params.get('from') ?? billingToday())
  const [to, setTo] = useState(params.get('to') ?? '')
  const [period, setPeriod] = useState(
    kind === 'reports'
      ? getParentReportPeriod(params.get('period'))
      : (params.get('period') ?? ''),
  )
  const [status, setStatus] = useState(params.get('status') ?? '')
  const showAllPeriods = kind === 'invoices' && !period

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      next.delete('page')
      const values: Record<string, string> =
        kind === 'schedule'
          ? { studentId, from: from || billingToday(), to }
          : kind === 'invoices'
            ? { studentId, period, status }
            : { studentId, period }
      for (const [key, value] of Object.entries(values)) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      return next
    })
    onClose()
  }

  return (
    <Dialog
      id={`parent-${kind}-filter-dialog`}
      title={`Filter ${titles[kind]}`}
      size="small"
      className="max-w-[390px]"
      onDismiss={onClose}
      initialFocusSelector="#schedule-filter-child"
      returnFocusSelector={`#parent-${kind}-filter`}
    >
      <DialogForm onSubmit={apply}>
        <DialogBody>
          <div className="grid gap-4">
            <label
              htmlFor="schedule-filter-child"
              className="text-xs font-semibold"
            >
              Anak
              <Select
                id="schedule-filter-child"
                className={kind === 'invoices' ? 'mt-1 font-normal' : 'mt-1'}
                value={studentId}
                onChange={(event) => setStudentId(event.target.value)}
                disabled={children.isPending || children.isError}
              >
                <option value="">Semua anak</option>
                {children.data?.map(({ student }) => (
                  <option key={student.id} value={student.id}>
                    {student.name}
                    {student.status === 'inactive' ? ' (nonaktif)' : ''}
                  </option>
                ))}
              </Select>
            </label>
            {children.isError ? (
              <p className="text-xs" role="alert">
                Daftar anak gagal dimuat.{' '}
                <button
                  type="button"
                  className="underline"
                  onClick={() => void children.refetch()}
                >
                  Coba lagi
                </button>
              </p>
            ) : null}
            {kind === 'schedule' ? (
              <>
                <label
                  htmlFor="schedule-filter-from"
                  className="text-xs font-semibold"
                >
                  Dari tanggal
                  <Input
                    id="schedule-filter-from"
                    className={dateInputClassName}
                    type="date"
                    required
                    value={from}
                    onChange={(event) => setFrom(event.target.value)}
                  />
                </label>
                <label
                  htmlFor="schedule-filter-to"
                  className="text-xs font-semibold"
                >
                  Sampai tanggal
                  <Input
                    id="schedule-filter-to"
                    className={dateInputClassName}
                    type="date"
                    min={from}
                    value={to}
                    onChange={(event) => setTo(event.target.value)}
                  />
                </label>
              </>
            ) : (
              <div>
                <label
                  htmlFor="parent-filter-period"
                  className="block text-xs font-semibold"
                >
                  {kind === 'reports' ? 'Periode laporan' : 'Periode'}
                </label>
                <div className="group relative">
                  <Input
                    id="parent-filter-period"
                    className={cn(
                      dateInputClassName,
                      kind === 'invoices' && 'font-normal',
                      showAllPeriods &&
                        'text-transparent focus:text-foreground',
                    )}
                    type="month"
                    required={kind === 'reports'}
                    value={period}
                    aria-describedby={
                      showAllPeriods ? 'parent-filter-period-empty' : undefined
                    }
                    onChange={(event) => setPeriod(event.target.value)}
                  />
                  {showAllPeriods ? (
                    <span
                      id="parent-filter-period-empty"
                      className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-normal group-focus-within:sr-only"
                    >
                      Semua periode
                    </span>
                  ) : null}
                </div>
              </div>
            )}
            {kind === 'invoices' ? (
              <label
                htmlFor="parent-filter-status"
                className="text-xs font-semibold"
              >
                Status
                <Select
                  id="parent-filter-status"
                  className="mt-1 font-normal"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="">Semua status</option>
                  <option value="unpaid">Belum bayar</option>
                  <option value="overdue">Terlambat</option>
                  <option value="paid">Lunas</option>
                </Select>
              </label>
            ) : null}
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setStudentId('')
              setFrom(billingToday())
              setTo('')
              setPeriod(kind === 'reports' ? billingToday().slice(0, 7) : '')
              setStatus('')
            }}
          >
            Reset filter
          </Button>
          <Button
            type="submit"
            disabled={children.isPending || children.isError}
          >
            Terapkan Filter
          </Button>
        </DialogFooter>
      </DialogForm>
    </Dialog>
  )
}
