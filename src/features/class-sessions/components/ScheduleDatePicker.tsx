import { useEffect, useId, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { sessionDateLabel, shiftDate } from '../api'

const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const

export function ScheduleDatePicker({
  selectedDate,
  today,
  onDateChange,
}: {
  selectedDate: string
  today: string
  onDateChange: (date: string) => void
}) {
  const monthInputId = useId()
  const dateListRef = useRef<HTMLDivElement>(null)
  const selectedDateRef = useRef<HTMLButtonElement>(null)
  const visibleDates = getMonthDates(selectedDate)

  useEffect(() => {
    const dateList = dateListRef.current
    const selectedDateButton = selectedDateRef.current

    if (!dateList || !selectedDateButton) {
      return
    }

    const centeredOffset =
      selectedDateButton.offsetLeft -
      (dateList.clientWidth - selectedDateButton.clientWidth) / 2

    dateList.scrollTo({ left: Math.max(0, centeredOffset) })
  }, [selectedDate])

  function changeMonth(month: string) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return

    onDateChange(month === today.slice(0, 7) ? today : `${month}-01`)
  }

  return (
    <div className="space-y-[18px]">
      <div className="flex justify-start">
        <Label htmlFor={monthInputId} className="sr-only">
          Pilih bulan dan tahun jadwal
        </Label>
        <Input
          id={monthInputId}
          type="month"
          className="max-w-[156px] text-xs"
          value={selectedDate.slice(0, 7)}
          onChange={(event) => changeMonth(event.currentTarget.value)}
        />
      </div>

      <div className="-mx-2 flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0"
          aria-label="Tanggal sebelumnya"
          onClick={() => onDateChange(shiftDate(selectedDate, -1))}
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </Button>
        <div
          ref={dateListRef}
          className="relative flex min-w-0 flex-1 gap-2 overflow-x-auto p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="group"
          aria-label="Pilih tanggal jadwal"
        >
          {visibleDates.map((date) => {
            const active = date === selectedDate

            return (
              <button
                ref={active ? selectedDateRef : undefined}
                key={date}
                type="button"
                className={
                  active
                    ? 'flex w-[46px] shrink-0 flex-col items-center gap-0.5 rounded-lg border border-primary bg-primary px-1 py-1.5 text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                    : 'flex w-[46px] shrink-0 flex-col items-center gap-0.5 rounded-lg border border-input bg-card px-1 py-1.5 text-foreground hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                }
                aria-pressed={active}
                aria-label={sessionDateLabel(date)}
                onClick={() => onDateChange(date)}
              >
                <span
                  className={`text-[10px] font-medium leading-[1.3] ${active ? 'text-white' : 'text-muted-foreground'}`}
                >
                  {dayNames[getDayIndex(date)]}
                </span>
                <span
                  className={`text-sm font-semibold leading-[1.3] ${active ? 'text-white' : 'text-foreground'}`}
                >
                  {Number(date.slice(8, 10))}
                </span>
              </button>
            )
          })}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0"
          aria-label="Tanggal berikutnya"
          onClick={() => onDateChange(shiftDate(selectedDate, 1))}
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}

function getMonthDates(selectedDate: string) {
  const month = selectedDate.slice(0, 7)
  const dates: string[] = []
  let candidate = `${month}-01`

  while (candidate.startsWith(month)) {
    dates.push(candidate)
    candidate = shiftDate(candidate, 1)
  }

  return dates
}

function getDayIndex(date: string) {
  return new Date(`${date}T00:00:00Z`).getUTCDay()
}
