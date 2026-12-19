import { type ReactNode } from 'react'

type PageHeaderProps = {
  title: string
  subtitle?: ReactNode
  aside?: ReactNode
}

export const PageHeader = ({ title, subtitle, aside }: PageHeaderProps) => (
  <div className="flex flex-wrap items-end justify-between gap-2">
    <div className="flex flex-col gap-1">
      <h1 className="text-[28px] leading-tight font-bold tracking-tight sm:text-[34px]">{title}</h1>
      {subtitle === undefined ? null : <p className="text-[15px] text-label-2">{subtitle}</p>}
    </div>
    {aside}
  </div>
)

type NoticeProps = {
  icon: ReactNode
  children: ReactNode
}

export const ErrorNotice = ({ icon, children }: NoticeProps) => (
  <div role="alert" className="flex gap-3 rounded-2xl bg-negative-soft p-4 text-[15px] text-negative">
    <span className="mt-0.5 shrink-0">{icon}</span>
    <div>{children}</div>
  </div>
)
