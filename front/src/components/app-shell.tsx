'use client'

import { observer } from 'mobx-react-lite'
import { LogOut, Moon, Plus, Sun, Ticket, UserRound } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import Skeleton from 'react-loading-skeleton'

import { ROUTES } from '@/config/routes'
import { useAuth } from '@/hooks/use-auth'
import { GlassButton, GlassCard } from '@/components/liquid-glass'

import styles from './app-shell.module.scss'

const roleLabels = {
  applicant: 'Заявитель',
  executor: 'Исполнитель',
  admin: 'Администратор',
} as const

export const AppShell = observer(function AppShell({
  children,
}: {
  children: ReactNode
}) {
  const auth = useAuth()
  const pathname = usePathname()
  const router = useRouter()
  const [dark, setDark] = useState(false)

  useEffect(() => {
    if (auth.ready && !auth.user) router.replace(ROUTES.LOGIN.create())
  }, [auth.ready, auth.user, router])

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'))
  }, [])

  if (!auth.ready || !auth.user) {
    return (
      <div className="mx-auto flex min-h-dvh w-[min(100%-32px,720px)] items-center">
        <GlassCard className="w-full p-7">
          <Skeleton
            count={4}
            borderRadius={14}
            baseColor="rgba(120, 130, 160, .14)"
          />
        </GlassCard>
      </div>
    )
  }

  const toggleTheme = () => {
    const next = !dark
    document.documentElement.classList.toggle('dark', next)
    localStorage.setItem('service-desk-theme', next ? 'dark' : 'light')
    setDark(next)
  }

  const logout = async () => {
    await auth.logout()
    router.replace(ROUTES.LOGIN.create())
  }

  return (
    <div className={styles.shell}>
      <header className={styles.nav}>
        <div className={styles.navInner}>
          <Link href={ROUTES.TICKETS.create()} className={styles.brand}>
            <span className={styles.brandMark}>
              <Ticket size={19} />
            </span>
            <span>Service Desk</span>
          </Link>
          <nav className={styles.links} aria-label="Основная навигация">
            <NavLink
              href={ROUTES.TICKETS.create()}
              active={pathname === ROUTES.TICKETS.path}
              icon={<Ticket size={16} />}
            >
              Заявки
            </NavLink>
            <NavLink
              href={ROUTES.NEW_TICKET.create()}
              active={pathname === ROUTES.NEW_TICKET.path}
              icon={<Plus size={16} />}
            >
              Новая заявка
            </NavLink>
          </nav>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Сменить тему"
              onClick={toggleTheme}
              className="grid size-10 cursor-pointer place-items-center rounded-full border border-black/10 bg-white/40 text-neutral-700 transition hover:bg-white/70 dark:border-white/15 dark:bg-white/10 dark:text-white"
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <GlassButton
              size="sm"
              onClick={logout}
              icon={<LogOut size={15} />}
              iconPosition="start"
            >
              Выйти
            </GlassButton>
          </div>
        </div>
      </header>
      <main className={styles.main}>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400">
            <UserRound size={15} />
            {auth.user.email}
          </div>
        </div>
        {children}
      </main>
    </div>
  )
})

function NavLink({
  href,
  active,
  icon,
  children,
}: {
  href: string
  active: boolean
  icon: ReactNode
  children: ReactNode
}) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition ${active ? 'bg-black/8 text-neutral-950 dark:bg-white/15 dark:text-white' : 'text-neutral-500 hover:bg-black/5 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white'}`}
    >
      {icon}
      {children}
    </Link>
  )
}
