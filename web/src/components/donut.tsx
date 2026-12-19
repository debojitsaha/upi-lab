import { useState } from 'react'

import { type Transaction } from '@/schema/ledger'
import { categorySlices } from '@/lib/category'
import { categoryTotals, formatInr, formatInrCompact } from '@/lib/ledger'
import { cn } from '@/lib/utils'

type CategoryDonutProps = {
  rows: Transaction[]
}

const mSize = 168
const mStroke = 22
const mRadius = (mSize - mStroke) / 2
const mCircumference = 2 * Math.PI * mRadius
const mGap = 2

// a ring of arcs, each a dashed circle offset to its start, so colours come straight from the theme tokens
export const CategoryDonut = ({ rows }: CategoryDonutProps) => {
  const [active, setActive] = useState<string | null>(null)
  const slices = categorySlices(categoryTotals(rows))
  const total = slices.reduce((sum, slice) => sum + slice.total, 0)
  const focused = slices.find((slice) => slice.key === active)
  let offset = 0

  return (
    <figure className="flex min-w-0 flex-col gap-4 rounded-2xl bg-surface p-4 sm:p-5">
      <figcaption className="text-[13px] font-medium text-label-2">Where it went</figcaption>
      {total === 0 ? (
        <p className="py-8 text-center text-[15px] text-label-2">No spend in this view.</p>
      ) : (
        <div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
          <div className="relative shrink-0" style={{ width: mSize, height: mSize }}>
            <svg width={mSize} height={mSize} viewBox={`0 0 ${mSize} ${mSize}`} className="-rotate-90" aria-hidden="true">
              {slices.map((slice) => {
                const length = (slice.total / total) * mCircumference
                const dash = Math.max(0, length - (slices.length > 1 ? mGap : 0))
                const start = offset
                offset += length
                return (
                  <circle
                    key={slice.key}
                    cx={mSize / 2}
                    cy={mSize / 2}
                    r={mRadius}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={active === slice.key ? mStroke + 4 : mStroke}
                    strokeDasharray={`${dash} ${mCircumference - dash}`}
                    strokeDashoffset={-start}
                    className={cn('transition-[opacity,stroke-width]', active !== null && active !== slice.key ? 'opacity-35' : 'opacity-100')}
                    onPointerEnter={() => setActive(slice.key)}
                    onPointerLeave={() => setActive(null)}
                  />
                )
              })}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[12px] text-label-2 capitalize">{focused === undefined ? 'Total' : focused.label}</span>
              <span className="text-[17px] font-semibold tabular-nums">{formatInrCompact(focused?.total ?? total)}</span>
            </div>
          </div>
          <ul className="flex w-full min-w-0 flex-col gap-1">
            {slices.map((slice) => (
              <li
                key={slice.key}
                onPointerEnter={() => setActive(slice.key)}
                onPointerLeave={() => setActive(null)}
                className={cn('flex items-center gap-2 rounded-lg px-2 py-1 text-[13px]', active === slice.key ? 'bg-fill' : '')}
              >
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: slice.color }} />
                <span className="min-w-0 flex-1 truncate capitalize">{slice.label}</span>
                <span className="text-label-2 tabular-nums">{Math.round((slice.total / total) * 100)}%</span>
                <span className="w-20 text-right font-medium tabular-nums">{formatInr(slice.total)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <table className="sr-only">
        <caption>Spend by category</caption>
        <tbody>
          {slices.map((slice) => (
            <tr key={slice.key}>
              <th scope="row">{slice.label}</th>
              <td>{formatInr(slice.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
