import { useState } from 'react'

import { type Transaction } from '@/schema/ledger'
import { formatInr, formatInrCompact, monthlySpend, yearlySpend } from '@/lib/ledger'
import { cn } from '@/lib/utils'

const mMonthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const mSeries = ['bg-series-1', 'bg-series-2', 'bg-series-3'] as const
const mHeight = 160

type Bar = { key: string; label: string; value: number; tone: string; group: string }

const monthLabel = (month: string) => `${mMonthNames[Number(month.slice(5, 7)) - 1]} ${month.slice(2, 4)}`

const niceMax = (value: number) => {
  if (value <= 0) return 1
  const step = 10 ** Math.floor(Math.log10(value))
  return Math.ceil(value / step) * step
}

type BarsProps = {
  title: string
  bars: Bar[]
  groups: string[]
  legend?: { label: string; tone: string }[]
}

// bars in HTML rather than SVG so they use the theme's colour tokens and stay crisp at any width
const Bars = ({ title, bars, groups, legend }: BarsProps) => {
  const [active, setActive] = useState<string | null>(null)
  const max = niceMax(Math.max(...bars.map((bar) => bar.value), 0))
  const focused = bars.find((bar) => bar.key === active)

  return (
    <figure className="flex min-w-0 flex-col gap-3 rounded-2xl bg-surface p-4 sm:p-5">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[17px] font-semibold">{title}</span>
        <span className="text-[13px] text-label-2 tabular-nums" aria-live="polite">
          {focused === undefined ? `Scale to ${formatInrCompact(max)}` : `${focused.label}: ${formatInr(focused.value)}`}
        </span>
      </figcaption>
      {legend === undefined || legend.length < 2 ? null : (
        <ul className="flex flex-wrap gap-3 text-[13px] text-label-2">
          {legend.map((item) => (
            <li key={item.label} className="flex items-center gap-1.5">
              <span className={cn('size-2.5 rounded-full', item.tone)} />
              {item.label}
            </li>
          ))}
        </ul>
      )}
      <div className="relative" style={{ height: mHeight }} aria-hidden="true">
        {[1, 0.5].map((fraction) => (
          <div
            key={fraction}
            className="absolute inset-x-0 border-t border-dashed border-separator"
            style={{ bottom: mHeight * fraction }}
          />
        ))}
        <div className="absolute inset-0 flex items-end gap-2 border-b border-separator">
          {groups.map((group) => (
            <div key={group} className="flex h-full min-w-0 flex-1 items-end justify-center gap-0.5">
              {bars
                .filter((bar) => bar.group === group)
                .map((bar) => (
                  <div
                    key={bar.key}
                    onPointerEnter={() => setActive(bar.key)}
                    onPointerLeave={() => setActive(null)}
                    className="flex h-full max-w-10 flex-1 items-end"
                  >
                    <div
                      className={cn(
                        'w-full rounded-t-[4px] transition-opacity',
                        bar.tone,
                        active !== null && active !== bar.key ? 'opacity-40' : 'opacity-100',
                      )}
                      style={{ height: `${(bar.value / max) * 100}%`, minHeight: bar.value > 0 ? 2 : 0 }}
                    />
                  </div>
                ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex gap-2 text-[11px] text-label-2" aria-hidden="true">
        {groups.map((group) => (
          <span key={group} className="min-w-0 flex-1 truncate text-center">
            {group}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {bars.map((bar) => (
            <tr key={bar.key}>
              <th scope="row">{bar.label}</th>
              <td>{formatInr(bar.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

type ChartsProps = {
  rows: Transaction[]
}

export const SpendCharts = ({ rows }: ChartsProps) => {
  const months = monthlySpend(rows)
  const years = yearlySpend(rows)
  if (months.length === 0) return null
  const usedMonths = mMonthNames.filter((_, index) => years.some((year) => (year.months[index] ?? 0) > 0))

  return (
    <section aria-label="Spend over time" className="grid gap-4 lg:grid-cols-2">
      <Bars
        title="Spend by month"
        groups={months.map(({ month }) => monthLabel(month))}
        bars={months.map(({ month, total }) => ({
          key: month,
          group: monthLabel(month),
          label: monthLabel(month),
          value: total,
          tone: 'bg-accent',
        }))}
      />
      {years.length < 2 ? (
        <div className="flex flex-col justify-center gap-1 rounded-2xl bg-surface p-4 sm:p-5">
          <span className="text-[17px] font-semibold">Year to year</span>
          <span className="text-[28px] font-bold tracking-tight tabular-nums">{formatInr(years[0]?.total ?? 0)}</span>
          <span className="text-[13px] text-label-2">
            spent in {years[0]?.year}. Upload statements covering more than one year to compare the same months across
            years.
          </span>
        </div>
      ) : (
        <Bars
          title="Year to year"
          groups={usedMonths}
          legend={years.map(({ year }, index) => ({ label: year, tone: mSeries[index] ?? 'bg-label-3' }))}
          bars={usedMonths.flatMap((name) =>
            years.map(({ year, months: values }, index) => ({
              key: `${year}-${name}`,
              group: name,
              label: `${name} ${year}`,
              value: values[mMonthNames.indexOf(name)] ?? 0,
              tone: mSeries[index] ?? 'bg-label-3',
            })),
          )}
        />
      )}
    </section>
  )
}
