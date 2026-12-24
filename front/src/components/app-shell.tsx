'use client'

import { observer } from 'mobx-react-lite'
import { LogOut, ShieldCheck, Ticket, UserRound } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import Skeleton from 'react-loading-skeleton'

import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from '@/components/liquid-glass/glass-dropdown-menu'
import { GlassCard } from '@/components/liquid-glass'
import { ROUTES } from '@/config/routes'
import { useAuth } from '@/hooks/use-auth'
import { cn } from 'cn'

import styles from './app-shell.module.scss'

export const AppShell = observer(function AppShell({
  children,
}: {
  children: ReactNode
}) {
  const auth = useAuth()
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    if (auth.ready && !auth.user) {
      router.replace(ROUTES.LOGIN.create())
    }
  }, [auth.ready, auth.user, router])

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

  const isAdmin = auth.user.role === 'admin'

  const logout = async () => {
    await auth.logout()
    router.replace(ROUTES.LOGIN.create())
  }

  const isActive = (path: string) => pathname.startsWith(path)

  const initials = auth.user.email.charAt(0).toUpperCase()

  return (
    <div className={styles.shell}>
      <header className={styles.nav}>
        <div className={styles.navInner}>
          <Link href={ROUTES.TICKETS.create()} className={styles.brand}>
            <span>Service Desk</span>
          </Link>

          <nav className={styles.links} aria-label="Основная навигация">
            <Link
              href={ROUTES.TICKETS.create()}
              className={cn(styles.link, {
                [styles.linkActive]: isActive(ROUTES.TICKETS.path),
              })}
            >
              <Ticket size={17} />
              <span>Заявки</span>
            </Link>

            {isAdmin && (
              <Link
                href="/admin"
                className={cn(styles.link, styles.adminLink, {
                  [styles.linkActive]: isActive('/admin'),
                })}
              >
                <ShieldCheck size={17} />
                <span>Админ-панель</span>
              </Link>
            )}
          </nav>

          <div className={styles.navActions}>
            <GlassDropdownMenu>
              <GlassDropdownMenuTrigger
                className={styles.avatarTrigger}
                aria-label="Открыть меню профиля"
              >
                <span className={styles.avatar}>
                  {auth.user.avatar ? (
                    <Image
                      src={auth.user.avatar}
                      alt=""
                      className={styles.avatarImage}
                    />
                  ) : (
                    initials
                  )}
                </span>
              </GlassDropdownMenuTrigger>

              <GlassDropdownMenuContent align="end">
                <div className={styles.menuUser}>
                  <span className={styles.menuAvatar}>{initials}</span>

                  <div className={styles.menuUserInfo}>
                    <span className={styles.menuEmail}>{auth.user.email}</span>
                  </div>
                </div>

                <GlassDropdownMenuSeparator />

                <GlassDropdownMenuItem onSelect={() => router.push('/profile')}>
                  <UserRound size={16} />
                  Профиль
                </GlassDropdownMenuItem>

                <GlassDropdownMenuSeparator />

                <GlassDropdownMenuItem destructive onSelect={logout}>
                  <LogOut size={16} />
                  Выйти
                </GlassDropdownMenuItem>
              </GlassDropdownMenuContent>
            </GlassDropdownMenu>
          </div>
        </div>
      </header>

      <main className={styles.main}>{children}</main>
    </div>
  )
})
