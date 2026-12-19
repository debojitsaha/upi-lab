import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react'

import { type Series } from '@/lib/spend'

type LineChartProps = {
  series: Series[]
  colors: string[]
  xLabels: string[]
  tickEvery: number
  formatY: (value: number) => string
  tooltip: (index: number) => ReactNode
}

const mPad = { top: 44, right: 8, bottom: 22, left: 44 }

const niceMax = (value: number) => {
  if (value <= 0) return 1
  const step = 10 ** Math.floor(Math.log10(value))
  return Math.ceil(value / step) * step
}

// splits a series at nulls so a gap never draws as a line
const segments = (values: (number | null)[], x: (index: number) => number, y: (value: number) => number) => {
  const paths: string[] = []
  let current = ''
  values.forEach((value, index) => {
    if (value === null) {
      if (current !== '') paths.push(current)
      current = ''
      return
    }
    current += `${current === '' ? 'M' : 'L'}${x(index).toFixed(1)},${y(value).toFixed(1)}`
  })
  if (current !== '') paths.push(current)
  return paths
}

// first series is the main one: solid with a soft fill; the rest draw dashed behind it for comparison
export const LineChart = ({ series, colors, xLabels, tickEvery, formatY, tooltip }: LineChartProps) => {
  const box$ = useRef<HTMLDivElement>(null)
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 })
  const [active, setActive] = useState<number | null>(null)

  useEffect(() => {
    const box = box$.current
    if (box === null) return
    const observer = new ResizeObserver(([entry]) =>
      setSize({ width: entry?.contentRect.width ?? 0, height: entry?.contentRect.height ?? 0 }),
    )
    observer.observe(box)
    return () => observer.disconnect()
  }, [])

  const count = xLabels.length
  const max = niceMax(Math.max(0, ...series.flatMap((item) => item.values.map((value) => value ?? 0))))
  const innerWidth = Math.max(0, width - mPad.left - mPad.right)
  const innerHeight = height - mPad.top - mPad.bottom
  const x = (index: number) => mPad.left + (count <= 1 ? innerWidth / 2 : (index / (count - 1)) * innerWidth)
  const y = (value: number) => mPad.top + innerHeight - (value / max) * innerHeight
  const main = series[0]
  // thin the axis labels so neighbours never touch, whatever the width
  const step = Math.max(tickEvery, Math.ceil(30 / Math.max(1, innerWidth / Math.max(1, count - 1))))

  const handlePointer = (event: PointerEvent<SVGSVGElement>) => {
    const left = event.currentTarget.getBoundingClientRect().left
    const ratio = (event.clientX - left - mPad.left) / Math.max(1, innerWidth)
    setActive(Math.min(count - 1, Math.max(0, Math.round(ratio * (count - 1)))))
  }

  const activeValue = active === null || main === undefined ? null : (main.values[active] ?? null)

  return (
    <div ref={box$} className="relative min-h-56 w-full flex-1">
      {width === 0 || height === 0 ? null : (
        <svg
          width={width}
          height={height}
          className="absolute inset-0 block touch-pan-y select-none"
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={() => setActive(null)}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="line-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={colors[0]} stopOpacity="0.22" />
              <stop offset="100%" stopColor={colors[0]} stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 0.5, 1].map((fraction) => (
            <g key={fraction}>
              <line
                x1={mPad.left}
                x2={width - mPad.right}
                y1={y(max * fraction)}
                y2={y(max * fraction)}
                stroke="var(--separator)"
                strokeDasharray={fraction === 0 ? undefined : '2 4'}
              />
              <text x={mPad.left - 8} y={y(max * fraction) + 4} textAnchor="end" className="fill-label-3 text-[11px] tabular-nums">
                {formatY(max * fraction)}
              </text>
            </g>
          ))}
          {xLabels.map((label, index) =>
            index % step === 0 || (index === count - 1 && (count - 1) % step >= step / 2) ? (
              <text key={label} x={x(index)} y={height - 6} textAnchor="middle" className="fill-label-3 text-[11px]">
                {label}
              </text>
            ) : null,
          )}
          {series
            .slice(1)
            .toReversed()
            .map((item, reversedIndex) => {
              const color = colors[series.length - 1 - reversedIndex] ?? 'var(--label-3)'
              return segments(item.values, x, y).map((path) => (
                <path key={`${item.key}${path}`} d={path} fill="none" stroke={color} strokeWidth={1.5} strokeDasharray="4 4" />
              ))
            })}
          {main === undefined
            ? null
            : segments(main.values, x, y).map((path) => {
                const points = path.slice(1).split('L')
                const lastX = points.at(-1)?.split(',')[0] ?? '0'
                const firstX = points[0]?.split(',')[0] ?? '0'
                const baseline = y(0).toFixed(1)
                return (
                  <g key={path}>
                    <path d={`${path}L${lastX},${baseline}L${firstX},${baseline}Z`} fill="url(#line-fill)" />
                    <path d={path} fill="none" stroke={colors[0]} strokeWidth={2.25} strokeLinejoin="round" strokeLinecap="round" />
                  </g>
                )
              })}
          {active === null ? null : (
            <g>
              <line x1={x(active)} x2={x(active)} y1={mPad.top} y2={y(0)} stroke="var(--label-3)" strokeWidth={1} />
              {activeValue === null ? null : (
                <circle cx={x(active)} cy={y(activeValue)} r={4.5} fill={colors[0]} stroke="var(--surface)" strokeWidth={2} />
              )}
            </g>
          )}
        </svg>
      )}
      {active === null ? null : (
        <div
          className="pointer-events-none absolute top-0 z-10 rounded-xl bg-surface px-3 py-2 text-[12px] whitespace-nowrap shadow-[0_8px_24px_rgb(0_0_0/0.16),0_0_0_0.5px_var(--separator)]"
          style={{
            left: Math.min(Math.max(x(active), 70), width - 70),
            transform: 'translateX(-50%)',
          }}
        >
          {tooltip(active)}
        </div>
      )}
    </div>
  )
}
