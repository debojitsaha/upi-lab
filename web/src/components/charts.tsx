import { useMemo, useState } from 'react'

import { LineChart } from '@/components/ui/line'
import { Segmented } from '@/components/ui/segmented'
import { CategoryDonut } from '@/components/donut'

import { type Month, type Transaction } from '@/schema/ledger'
import { formatInr, formatInrCompact, monthName, monthsOf } from '@/lib/ledger'
import {
  type Series,
  cumulativeByDay,
  hasMonth,
  lastValue,
  monthlyInYear,
  monthTitle,
  previousMonth,
} from '@/lib/spend'

type Period = 'month' | 'year'

const mPeriodOptions = [
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
] as const

const mColors = ['var(--cat-1)', 'var(--label-3)']

type SpendCardProps = {
  rows: Transaction[]
  month: Month
}

const difference = (current: number, previous: number, against: string) => {
  const gap = current - previous
  return gap === 0 ? `Same as ${against}` : `${formatInr(Math.abs(gap))} ${gap > 0 ? 'more' : 'less'} than ${against}`
}

// Month: running spend through the month against the month before; Year: spend per month against the year before
const SpendCard = ({ rows, month }: SpendCardProps) => {
  const [period, setPeriod] = useState<Period>('month')
  const months = useMemo(() => monthsOf(rows), [rows])
  const newest = months.at(-1) ?? ''
  const focus = month === 'all' || !months.includes(month) ? newest : month

  const view = useMemo(() => {
    if (period === 'month') {
      const before = previousMonth(focus)
      const series: Series[] = [{ key: focus, label: monthTitle(focus), values: cumulativeByDay(rows, focus, focus === newest) }]
      if (hasMonth(rows, before)) series.push({ key: before, label: monthTitle(before), values: cumulativeByDay(rows, before) })
      const length = Math.max(...series.map((item) => item.values.length))
      return {
        series,
        title: monthTitle(focus),
        against: hasMonth(rows, before) ? monthTitle(before) : null,
        xLabels: Array.from({ length }, (_, index) => String(index + 1)),
        tickEvery: 7,
        unit: (index: number) => `${monthName(Number(focus.slice(5, 7)) - 1)} ${index + 1}`,
      }
    }
    const year = focus.slice(0, 4)
    const before = String(Number(year) - 1)
    const series: Series[] = [{ key: year, label: year, values: monthlyInYear(rows, year) }]
    if (rows.some((row) => row.date.startsWith(before))) series.push({ key: before, label: before, values: monthlyInYear(rows, before) })
    return {
      series,
      title: year,
      against: series.length > 1 ? before : null,
      xLabels: Array.from({ length: 12 }, (_, index) => monthName(index)),
      tickEvery: 1,
      unit: (index: number) => monthName(index),
    }
  }, [period, focus, newest, rows])

  const main = view.series[0]
  const total = period === 'month' ? lastValue(main?.values ?? []) : (main?.values ?? []).reduce<number>((sum, value) => sum + (value ?? 0), 0)
  const compare = view.series[1]
  const comparison = (() => {
    if (compare === undefined || view.against === null) return null
    if (period === 'year') return difference(total, compare.values.reduce<number>((sum, value) => sum + (value ?? 0), 0), view.against)
    const day = (main?.values.filter((value) => value !== null).length ?? 1) - 1
    return difference(total, compare.values[Math.min(day, compare.values.length - 1)] ?? 0, `${view.against} by this day`)
  })()

  return (
    <figure className="flex min-h-0 min-w-0 flex-col gap-3 rounded-2xl bg-surface p-4 sm:p-5">
      <figcaption className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[13px] font-medium text-label-2">Spent in {view.title}</span>
          <span className="text-[28px] leading-tight font-semibold tracking-tight tabular-nums">{formatInr(total)}</span>
          {comparison === null ? null : <span className="text-[13px] text-label-2">{comparison}</span>}
        </div>
        <Segmented label="Period" value={period} options={mPeriodOptions} onChange={setPeriod} />
      </figcaption>
      {main === undefined || focus === '' ? null : (
        <LineChart
          series={view.series}
          colors={mColors}
          xLabels={view.xLabels}
          tickEvery={view.tickEvery}
          formatY={formatInrCompact}
          tooltip={(index) => (
            <div className="flex flex-col gap-0.5">
              <span className="text-label-2">{view.unit(index)}</span>
              {view.series.map((item, position) => (
                <span key={item.key} className="flex items-center gap-1.5 tabular-nums">
                  <span className="size-2 rounded-full" style={{ background: mColors[position] }} />
                  {item.label}: {item.values[index] === null || item.values[index] === undefined ? '—' : formatInr(item.values[index] ?? 0)}
                </span>
              ))}
            </div>
          )}
        />
      )}
      {compare === undefined ? null : (
        <ul className="flex gap-4 text-[12px] text-label-2">
          {view.series.map((item, position) => (
            <li key={item.key} className="flex items-center gap-1.5">
              <span
                className="h-0.5 w-3.5 rounded-full"
                style={{ background: position === 0 ? mColors[0] : `repeating-linear-gradient(90deg, ${mColors[1]} 0 3px, transparent 3px 6px)` }}
              />
              {item.label}
            </li>
          ))}
        </ul>
      )}
      <table className="sr-only">
        <caption>Spend in {view.title}</caption>
        <tbody>
          {view.xLabels.map((label, index) => (
            <tr key={label + String(index)}>
              <th scope="row">{view.unit(index)}</th>
              {view.series.map((item) => (
                <td key={item.key}>{formatInr(item.values[index] ?? 0)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

type ChartsProps = {
  rows: Transaction[]
  month: Month
}

export const SpendCharts = ({ rows, month }: ChartsProps) =>
  rows.some((row) => row.direction === 'debit') ? (
    <section aria-label="Spend" className="grid gap-4 lg:h-112 lg:grid-cols-[3fr_2fr]">
      <SpendCard rows={rows} month={month} />
      <CategoryDonut rows={month === 'all' ? rows : rows.filter((row) => row.date.startsWith(month))} />
    </section>
  ) : null
