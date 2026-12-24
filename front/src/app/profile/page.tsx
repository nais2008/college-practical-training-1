'use client'

import { observer } from 'mobx-react-lite'
import { AtSign, CalendarDays, ShieldCheck, UserRound } from 'lucide-react'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Skeleton from 'react-loading-skeleton'

import { GlassCard } from '@/components/liquid-glass'
import { ROUTES } from '@/config/routes'
import { useAuth } from '@/hooks/use-auth'
import ProtectedLayout from '@/layouts/protected-layout'
import Image from 'next/image'

const ROLE_LABELS = {
  applicant: 'Заявитель',
  executor: 'Исполнитель',
  admin: 'Администратор',
} as const

export default observer(function ProfilePage() {
  const auth = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (auth.ready && !auth.user) {
      router.replace(ROUTES.LOGIN.create())
    }
  }, [auth.ready, auth.user, router])

  if (!auth.ready || !auth.user) {
    return (
      <div className="space-y-4">
        <Skeleton height={180} borderRadius={20} />
        <Skeleton height={240} borderRadius={20} />
      </div>
    )
  }

  const user = auth.user
  const role = user.role

  const initials = user.email.split('@')[0].slice(0, 2).toUpperCase()

  return (
    <ProtectedLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <GlassCard className="overflow-hidden p-0">
          <div className="h-32 bg-gradient-to-r from-indigo-500/20 via-violet-500/20 to-blue-500/20" />

          <div className="px-6 pb-7">
            <div className="-mt-12 flex flex-wrap items-end justify-between gap-4">
              <div className="grid size-24 place-items-center overflow-hidden rounded-3xl border-4 border-white bg-gradient-to-br from-indigo-500 to-violet-600 text-2xl font-semibold text-white shadow-lg dark:border-neutral-900">
                {user.avatar ? (
                  <Image
                    src={user.avatar}
                    alt="Аватар пользователя"
                    className="size-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>

              <span className="mb-2 inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-300">
                <ShieldCheck size={14} />
                {ROLE_LABELS[role]}
              </span>
            </div>

            <div className="mt-5">
              <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-white">
                Мой профиль
              </h1>

              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                Информация о вашей учетной записи
              </p>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="space-y-6 p-6">
          <div>
            <h2 className="text-base font-semibold text-neutral-900 dark:text-white">
              Личная информация
            </h2>

            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              Основные данные вашей учетной записи
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-2xl border border-black/5 bg-white/30 p-4 dark:border-white/10 dark:bg-white/5">
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-500/10 text-indigo-500">
                <AtSign size={19} />
              </div>

              <div className="min-w-0">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Электронная почта
                </p>

                <p className="mt-1 text-sm font-medium break-all text-neutral-900 dark:text-white">
                  {user.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-black/5 bg-white/30 p-4 dark:border-white/10 dark:bg-white/5">
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-500/10 text-violet-500">
                <UserRound size={19} />
              </div>

              <div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Роль в системе
                </p>

                <p className="mt-1 text-sm font-medium text-neutral-900 dark:text-white">
                  {ROLE_LABELS[role]}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-black/5 bg-white/30 p-4 dark:border-white/10 dark:bg-white/5">
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-500/10 text-blue-500">
                <CalendarDays size={19} />
              </div>

              <div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  ID учетной записи
                </p>

                <p className="mt-1 text-sm font-medium text-neutral-900 tabular-nums dark:text-white">
                  #{user.id}
                </p>
              </div>
            </div>
          </div>
        </GlassCard>
      </div>
    </ProtectedLayout>
  )
})
