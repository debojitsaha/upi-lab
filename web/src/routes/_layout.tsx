import { DownloadSimpleIcon, GithubLogoIcon, ListBulletsIcon, SparkleIcon } from '@phosphor-icons/react'
import { Link, Outlet, createFileRoute } from '@tanstack/react-router'

import { ThemeSwitch } from '@/components/theme'

import { useThemeSync } from '@/hooks/theme'
import { mPostUrl, mRepoUrl } from '@/constants/links'

export const Route = createFileRoute('/_layout')({
  component: LayoutRoute,
})

const mNavLinks = [
  { to: '/', label: 'Ledger', icon: ListBulletsIcon },
  { to: '/ask', label: 'Ask', icon: SparkleIcon },
  { to: '/export', label: 'Export', icon: DownloadSimpleIcon },
] as const

function LayoutRoute() {
  useThemeSync()

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-separator bg-chrome backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-[17px] font-semibold tracking-tight text-label">
            <span className="grid size-7 place-items-center rounded-[8px] bg-accent text-[11px] font-bold text-accent-fg">
              UPI
            </span>
            upi-lab
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-0.5 rounded-[9px] bg-fill p-0.5 sm:flex">
            {mNavLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                activeOptions={{ exact: true }}
                className="inline-flex h-8 items-center gap-1.5 rounded-[7px] px-3 text-[13px] font-medium text-label-2 transition-colors hover:text-label focus-visible:outline-2 focus-visible:outline-accent"
                activeProps={{
                  className:
                    'bg-surface text-label! shadow-[0_1px_3px_rgb(0_0_0/0.12)] dark:bg-fill-strong',
                }}
              >
                <link.icon className="size-4" />
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeSwitch compact />
            <a
              href={mRepoUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="View the source on GitHub"
              title="View the source on GitHub"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-fill px-3 text-[13px] font-medium text-label transition-colors hover:bg-fill-strong focus-visible:outline-2 focus-visible:outline-accent"
            >
              <GithubLogoIcon weight="fill" className="size-4" />
              <span className="hidden md:inline">GitHub</span>
            </a>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-6 pb-28 sm:px-6 sm:pb-10">
        <Outlet />
      </main>
      <footer className="mx-auto hidden w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-6 pb-8 text-[13px] text-label-2 sm:flex">
        <span>Sample data is synthetic. Files you upload stay in this tab.</span>
        <span className="flex gap-4">
          <a href={mPostUrl} target="_blank" rel="noreferrer" className="hover:text-label">
            Write-up
          </a>
          <a href={mRepoUrl} target="_blank" rel="noreferrer" className="hover:text-label">
            Source on GitHub
          </a>
        </span>
      </footer>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-separator bg-chrome pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150 sm:hidden"
      >
        <div className="grid grid-cols-3">
          {mNavLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              activeOptions={{ exact: true }}
              className="flex h-[49px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-label-2"
              activeProps={{ className: 'text-accent!' }}
            >
              <link.icon weight="fill" className="size-6" />
              {link.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}
