import { useEffect, useId, useRef } from 'react'
import { ChevronDown } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { periodLabel } from '../invoice-format'

type InvoicePeriodFilterProps = {
  value: string
  onChange: (value: string) => void
}

export function InvoicePeriodFilter({
  value,
  onChange,
}: InvoicePeriodFilterProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null)
  const summaryRef = useRef<HTMLElement>(null)
  const inputId = useId()
  const label = !value
    ? 'Semua periode'
    : /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
      ? periodLabel(value)
      : 'Pilih bulan'

  useEffect(() => {
    function dismissOutside(event: Event) {
      const details = detailsRef.current
      if (
        details &&
        event.target instanceof Node &&
        !details.contains(event.target)
      )
        details.open = false
    }
    function dismissOnEscape(event: KeyboardEvent) {
      const details = detailsRef.current
      if (event.key === 'Escape' && details?.open) {
        event.preventDefault()
        details.open = false
        summaryRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', dismissOutside)
    document.addEventListener('focusin', dismissOutside)
    document.addEventListener('keydown', dismissOnEscape)
    return () => {
      document.removeEventListener('pointerdown', dismissOutside)
      document.removeEventListener('focusin', dismissOutside)
      document.removeEventListener('keydown', dismissOnEscape)
    }
  }, [])

  function selectPeriod(period: string) {
    onChange(period)
    if (detailsRef.current) detailsRef.current.open = false
    summaryRef.current?.focus()
  }

  return (
    <details ref={detailsRef} className="relative min-w-0">
      <summary
        ref={summaryRef}
        aria-label={`Filter periode: ${label}`}
        className="flex h-10 min-w-28 cursor-pointer list-none items-center justify-between gap-3 rounded-md border border-input bg-[var(--color-surface)] px-3 py-2 text-[13px] font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden"
      >
        <span>{label}</span>
        <ChevronDown
          className="h-4 w-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      </summary>
      <div
        role="group"
        aria-label="Pilihan periode invoice"
        className="absolute right-0 top-full z-20 mt-1 w-64 max-w-[calc(100vw-2rem)] space-y-3 rounded-md border border-input bg-[var(--color-surface)] p-3 shadow-[var(--shadow-md)]"
      >
        <label htmlFor={inputId} className="block text-[13px] font-semibold">
          Pilih bulan
        </label>
        <Input
          id={inputId}
          type="month"
          value={value}
          className="h-10 text-[13px] font-semibold"
          onChange={(event) => onChange(event.target.value)}
        />
        <Button
          type="button"
          variant="outline"
          className="w-full text-[13px] font-semibold"
          onClick={() => selectPeriod('')}
        >
          Semua periode
        </Button>
      </div>
    </details>
  )
}
