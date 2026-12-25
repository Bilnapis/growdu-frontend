import { useState, type FormEvent } from 'react'
import { CalendarDays, Search } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { TutorPageHeader } from '@/components/TutorPageHeader'
import {
  sessionDateLabel,
  isDate,
  todayInJakarta,
  useSessions,
} from '@/features/class-sessions/api'
import { ScheduleDatePicker } from '@/features/class-sessions/components/ScheduleDatePicker'
import { TutorScheduleCard } from '@/features/tutor-dashboard/components/TutorScheduleCard'

export function TutorSchedule() {
  const [params, setParams] = useSearchParams()
  const today = todayInJakarta()
  const dateParam = params.get('date')
  const selectedDate = isDate(dateParam) ? dateParam : today
  const [searchText, setSearchText] = useState(params.get('search') ?? '')
  const query = useSessions({
    from: selectedDate,
    to: selectedDate,
    page: 1,
    limit: 100,
    search: params.get('search') || undefined,
  })

  function updateParams(nextDate: string, nextSearch = params.get('search')) {
    const next = new URLSearchParams(params)
    next.set('date', nextDate)

    if (nextSearch) {
      next.set('search', nextSearch)
    } else {
      next.delete('search')
    }

    setParams(next)
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    updateParams(selectedDate, searchText.trim())
  }

  return (
    <main className="min-h-dvh bg-background pb-6 text-foreground">
      <div className="mx-auto w-full max-w-[390px]">
        <TutorPageHeader title="Jadwal Belajar" />
        <div className="mt-[18px] px-4">
          <ScheduleDatePicker
            selectedDate={selectedDate}
            today={today}
            onDateChange={updateParams}
          />
        </div>

        <form className="mt-[17px] px-4" role="search" onSubmit={search}>
          <div className="relative">
            <label htmlFor="tutor-schedule-search" className="sr-only">
              Cari nama kelompok
            </label>
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="tutor-schedule-search"
              type="search"
              value={searchText}
              className="h-10 pl-8 text-[11px] font-normal"
              placeholder="Cari nama kelompok"
              onChange={(event) => setSearchText(event.target.value)}
            />
          </div>
        </form>

        <section
          className="mt-[18px] grid gap-[18px] px-4"
          aria-label={`Jadwal ${sessionDateLabel(selectedDate)}`}
          aria-busy={query.isPending}
        >
          {query.isPending ? <ScheduleSkeleton /> : null}

          {query.isError ? (
            <Card className="p-5 text-center" role="alert">
              <h2 className="text-sm font-bold">Jadwal tidak dapat dimuat</h2>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Periksa koneksi Anda, lalu coba lagi.
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-4"
                onClick={() => void query.refetch()}
              >
                Coba lagi
              </Button>
            </Card>
          ) : null}

          {!query.isPending &&
          !query.isError &&
          query.data?.data.length === 0 ? (
            <Card className="p-5 text-center">
              <CalendarDays
                className="mx-auto h-6 w-6 text-muted-foreground"
                aria-hidden="true"
              />
              <h2 className="mt-3 text-sm font-bold">Belum ada jadwal</h2>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Tidak ada sesi mengajar pada tanggal ini.
              </p>
            </Card>
          ) : null}

          {query.data?.data.map((session) => (
            <div
              key={session.id}
              tabIndex={params.get('sessionId') === session.id ? -1 : undefined}
              className={
                params.get('sessionId') === session.id
                  ? 'rounded-xl ring-2 ring-primary ring-offset-2 ring-offset-background'
                  : undefined
              }
              aria-label={
                params.get('sessionId') === session.id
                  ? 'Sesi dari notifikasi'
                  : undefined
              }
            >
              <TutorScheduleCard session={session} />
            </div>
          ))}
        </section>
      </div>
    </main>
  )
}

function ScheduleSkeleton() {
  return (
    <div
      className="h-[248px] animate-pulse rounded-xl border bg-card"
      aria-label="Memuat jadwal"
    />
  )
}
