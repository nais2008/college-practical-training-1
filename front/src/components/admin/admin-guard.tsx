'use client'

import { ArrowLeft, ShieldAlert } from 'lucide-react'
import { observer } from 'mobx-react-lite'
import Link from 'next/link'
import type { ReactNode } from 'react'
import Skeleton from 'react-loading-skeleton'

import { ROLE_LABELS } from '@/components/admin/admin-constants'
import { GlassButton, GlassCard } from '@/components/liquid-glass'
import { ROUTES } from '@/config/routes'
import { useAuth } from '@/hooks/use-auth'

export const AdminGuard = observer(function AdminGuard({
  children,
}: {
  children: ReactNode
}) {
  const auth = useAuth()

  if (!auth.ready || !auth.user) {
    return (
      <GlassCard className="p-8">
        <Skeleton
          count={5}
          borderRadius={12}
          baseColor="rgba(120, 130, 160, .14)"
        />
      </GlassCard>
    )
  }

  if (auth.user.role !== 'admin') {
    return (
      <div className="mx-auto flex max-w-xl items-center justify-center py-12">
        <GlassCard className="w-full p-8 text-center sm:p-10">
          <div className="mx-auto mb-5 grid size-16 place-items-center rounded-full bg-rose-500/12 text-rose-600 dark:text-rose-400">
            <ShieldAlert size={30} />
          </div>

          <p className="text-xs font-bold tracking-[0.16em] text-rose-500 uppercase">
            Ошибка 403
          </p>

          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-neutral-900 dark:text-white">
            Доступ запрещён
          </h1>

          <p className="mt-3 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
            Админ-панель доступна только пользователям с ролью администратора.
            Ваша текущая роль:{' '}
            <span className="font-semibold text-neutral-800 dark:text-neutral-200">
              {ROLE_LABELS[auth.user.role]}
            </span>
            .
          </p>

          <div className="mt-7 flex justify-center">
            <GlassButton
              asChild
              material="tinted"
              className="bg-primary text-white"
              icon={<ArrowLeft size={16} />}
              iconPosition="start"
            >
              <Link href={ROUTES.TICKETS.create()}>Вернуться к заявкам</Link>
            </GlassButton>
          </div>
        </GlassCard>
      </div>
    )
  }

  return <>{children}</>
})
