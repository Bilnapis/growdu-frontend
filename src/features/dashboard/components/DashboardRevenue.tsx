import {
  useEffect,
  useId,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'

import { rupiah } from '@/features/payroll/format'
import type { YearlyRevenue } from '../api/dashboard-api'
import { useDashboardRevenue } from '../hooks/use-dashboard-data'
import { DashboardQueryFeedback } from './DashboardQueryFeedback'
import './DashboardRevenue.css'

const desktopQuery = '(min-width: 1024px)'
const plotWidth = 1072
const plotHeight = 200
const grid = { left: 64, top: 12, bottom: 168 }
const monthRange = { left: 82, right: 1028 }
const monthSpacing = (monthRange.right - monthRange.left) / 11
const million = 1_000_000
const tickMultipliers = [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10]
const formatNumber = new Intl.NumberFormat('id-ID')
const longMonth = new Intl.DateTimeFormat('id-ID', {
  month: 'long',
  timeZone: 'UTC',
})
const shortMonth = new Intl.DateTimeFormat('id-ID', {
  month: 'short',
  timeZone: 'UTC',
})

function subscribeToDesktop(onChange: () => void) {
  const media = window.matchMedia(desktopQuery)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function isDesktop() {
  return window.matchMedia(desktopQuery).matches
}

function getTickStep(peak: number) {
  if (peak === 0) return 15 * million

  const minimumStep = Math.max(1, peak / 4)
  const magnitude = 10 ** Math.floor(Math.log10(minimumStep))
  const multiplier = tickMultipliers.find(
    (value) => value * magnitude >= minimumStep,
  )
  return Math.ceil((multiplier ?? 10) * magnitude)
}

function formatAxisAmount(value: number, maximum: number) {
  if (maximum >= 1_000 * million)
    return `Rp ${formatNumber.format(value / (1_000 * million))} M`
  if (maximum >= million) return `Rp ${formatNumber.format(value / million)} jt`
  if (maximum >= 1_000) return `Rp ${formatNumber.format(value / 1_000)} rb`
  return `Rp ${formatNumber.format(value)}`
}

export function DashboardRevenue({ year }: { year: string }) {
  const desktop = useSyncExternalStore(subscribeToDesktop, isDesktop)
  return desktop ? <DashboardRevenueCard year={year} /> : null
}

function DashboardRevenueCard({ year }: { year: string }) {
  const titleId = useId()
  const revenue = useDashboardRevenue(year)

  return (
    <section
      aria-labelledby={titleId}
      className="dashboard-revenue mt-[22px] min-w-0 rounded-lg bg-card px-6 py-5 ring-1 ring-inset ring-border"
    >
      <header className="flex h-[46px] items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 id={titleId} className="text-lg font-bold leading-6">
            Grafik Pendapatan
          </h2>
          <p className="text-[13px] leading-[18px] text-muted-foreground">
            Pendapatan bulanan · Januari–Desember {year}
          </p>
        </div>
      </header>
      <div className="mt-4">
        {revenue.data && !revenue.error ? (
          <RevenuePlot year={revenue.data.year} months={revenue.data.months} />
        ) : (
          <div className="flex h-[200px] items-center justify-center">
            <DashboardQueryFeedback query={revenue} label="Grafik pendapatan" />
          </div>
        )}
      </div>
    </section>
  )
}

function RevenuePlot({ year, months }: YearlyRevenue) {
  const gradientId = useId()
  const [selection, setSelection] = useState<{
    index: number
    source: 'pointer' | 'keyboard'
  } | null>(null)
  const tooltipVisible = selection !== null

  useEffect(() => {
    if (!tooltipVisible) return
    function dismissTooltip(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') setSelection(null)
    }
    window.addEventListener('keydown', dismissTooltip)
    return () => window.removeEventListener('keydown', dismissTooltip)
  }, [tooltipVisible])

  const peak = Math.max(
    ...months.map(({ receivedAmount }) => receivedAmount ?? 0),
  )
  const step = getTickStep(peak)
  const maximum = step * 4
  const ticks = [4, 3, 2, 1, 0].map((division) => ({
    value: division * step,
    y: grid.bottom - (division / 4) * (grid.bottom - grid.top),
  }))
  const labels = months.map(({ month, receivedAmount }) => {
    const date = new Date(Date.UTC(2000, month - 1, 1))
    return {
      month,
      receivedAmount,
      name: longMonth.format(date),
      shortName: shortMonth.format(date),
      x: monthRange.left + (month - 1) * monthSpacing,
    }
  })
  const points = labels.flatMap(({ receivedAmount, ...label }) =>
    receivedAmount === null
      ? []
      : [
          {
            ...label,
            receivedAmount,
            y:
              grid.bottom -
              (receivedAmount / maximum) * (grid.bottom - grid.top),
          },
        ],
  )
  const firstPoint = points[0]
  const lastPoint = points.at(-1)
  const activeMonth = selection && labels[selection.index]
  const activePeriod = activeMonth ? `${activeMonth.name} ${year}` : ''
  const activePoint =
    activeMonth && points.find(({ month }) => month === activeMonth.month)
  const tooltipAnchor = activePoint ? activePoint.y : grid.top
  const placeTooltipAbove = tooltipAnchor >= 72
  const activeAmount = activeMonth
    ? activeMonth.receivedAmount === null
      ? 'Bulan mendatang'
      : rupiah(activeMonth.receivedAmount)
    : ''
  const line = points
    .map((point, index) => {
      const previous = points[index - 1]
      if (!previous) return `M ${point.x} ${point.y}`
      // Keep each curve between the two observed amounts.
      const handle = (point.x - previous.x) * 0.34
      return `C ${previous.x + handle} ${previous.y} ${point.x - handle} ${point.y} ${point.x} ${point.y}`
    })
    .join(' ')

  function clearSelection(source: 'pointer' | 'keyboard') {
    setSelection((current) => (current?.source === source ? null : current))
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') return
    const { left, width } = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - left) / width) * plotWidth
    if (x < grid.left || x > plotWidth) {
      clearSelection('pointer')
      return
    }
    const index = Math.min(
      labels.length - 1,
      Math.max(0, Math.round((x - monthRange.left) / monthSpacing)),
    )
    setSelection((current) =>
      current?.source === 'pointer' && current.index === index
        ? current
        : { index, source: 'pointer' },
    )
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = selection?.index ?? 0
    let index: number
    switch (event.key) {
      case 'ArrowLeft':
        index = Math.max(0, current - 1)
        break
      case 'ArrowRight':
        index = Math.min(labels.length - 1, current + 1)
        break
      case 'Home':
        index = 0
        break
      case 'End':
        index = labels.length - 1
        break
      default:
        return
    }
    event.preventDefault()
    setSelection({ index, source: 'keyboard' })
  }

  return (
    <div
      role="group"
      aria-label="Pendapatan per bulan. Gunakan panah kiri dan kanan untuk memilih bulan."
      tabIndex={0}
      className="relative h-[200px] rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => clearSelection('pointer')}
      onFocus={() =>
        setSelection((current) => current ?? { index: 0, source: 'keyboard' })
      }
      onBlur={() => clearSelection('keyboard')}
      onKeyDown={handleKeyDown}
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full overflow-visible"
        viewBox={`0 0 ${plotWidth} ${plotHeight}`}
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient
            id={gradientId}
            x1="0"
            y1={grid.top}
            x2="0"
            y2={grid.bottom}
            gradientUnits="userSpaceOnUse"
          >
            <stop
              offset="55%"
              stopColor="var(--color-primary)"
              stopOpacity="0.19"
            />
            <stop
              offset="100%"
              stopColor="var(--color-primary)"
              stopOpacity="0"
            />
          </linearGradient>
        </defs>
        {ticks.map(({ value, y }) => (
          <line
            key={value}
            x1={grid.left}
            x2={plotWidth}
            y1={y}
            y2={y}
            stroke={
              value === 0 ? 'var(--color-border)' : 'var(--color-neutral-100)'
            }
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {firstPoint && lastPoint && points.length > 1 && (
          <>
            <path
              d={`${line} L ${lastPoint.x} ${grid.bottom} H ${firstPoint.x} Z`}
              fill={`url(#${gradientId})`}
            />
            <path
              d={line}
              fill="none"
              stroke="var(--color-primary)"
              strokeWidth="2.5"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </>
        )}
        {activeMonth && (
          <line
            x1={activeMonth.x}
            x2={activeMonth.x}
            y1={grid.top}
            y2={grid.bottom}
            stroke="var(--color-neutral-400)"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {points.map(({ month, x, y }) => (
          <circle
            key={month}
            cx={x}
            cy={y}
            r={month === activeMonth?.month ? 5 : 3}
            fill="var(--color-surface)"
            stroke="var(--color-primary)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      <div
        aria-hidden="true"
        className="text-xs leading-4 text-muted-foreground"
      >
        {ticks.map(({ value, y }) => (
          <span
            key={value}
            className="absolute left-0 -translate-y-1/2 whitespace-nowrap text-right tabular-nums"
            style={{ top: y, width: `${(52 / plotWidth) * 100}%` }}
          >
            {formatAxisAmount(value, maximum)}
          </span>
        ))}
        {labels.map(({ month, name, shortName, x }) => (
          <span
            key={month}
            className="absolute top-[180px] -translate-x-1/2 whitespace-nowrap"
            style={{ left: `${(x / plotWidth) * 100}%` }}
          >
            <span className="dashboard-revenue__month-long">{name}</span>
            <span className="dashboard-revenue__month-short">{shortName}</span>
          </span>
        ))}
      </div>
      {activeMonth && (
        <div
          aria-hidden="true"
          className={`absolute z-10 w-40 -translate-x-1/2 rounded-md border bg-card px-3 py-2 text-sm shadow-md ${placeTooltipAbove ? '-translate-y-full' : ''}`}
          style={{
            left: `clamp(80px, ${(activeMonth.x / plotWidth) * 100}%, calc(100% - 80px))`,
            top: tooltipAnchor + (placeTooltipAbove ? -10 : 10),
          }}
          onPointerMove={(event) => event.stopPropagation()}
        >
          <p className="text-xs text-muted-foreground">{activePeriod}</p>
          <p className="mt-0.5 font-semibold tabular-nums">{activeAmount}</p>
        </div>
      )}
      <span role="status" className="sr-only">
        {selection?.source === 'keyboard' && activeMonth
          ? `${activePeriod}: ${activeAmount}`
          : ''}
      </span>
      <table className="sr-only">
        <caption>Data pendapatan bulanan</caption>
        <thead>
          <tr>
            <th scope="col">Bulan</th>
            <th scope="col">Pendapatan</th>
          </tr>
        </thead>
        <tbody>
          {labels.map(({ month, name, receivedAmount }) => (
            <tr key={month}>
              <th scope="row">{name}</th>
              <td>
                {receivedAmount === null
                  ? 'Bulan mendatang'
                  : rupiah(receivedAmount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
