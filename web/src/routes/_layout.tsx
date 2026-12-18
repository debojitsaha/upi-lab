import { DownloadSimpleIcon, ListBulletsIcon, QuestionIcon } from '@phosphor-icons/react'
import { Link, Outlet, createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_layout')({
  component: LayoutRoute,
})

const mNavLinks = [
  { to: '/', label: 'Ledger', icon: ListBulletsIcon },
  { to: '/ask', label: 'Ask', icon: QuestionIcon },
  { to: '/export', label: 'Export', icon: DownloadSimpleIcon },
] as const

function LayoutRoute() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="font-mono text-base font-semibold tracking-tight text-zinc-900">
            upi-lab
          </Link>
          <nav className="flex gap-1">
            {mNavLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                activeOptions={{ exact: true }}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                activeProps={{ className: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-700' }}
              >
                <link.icon className="size-4" />
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
