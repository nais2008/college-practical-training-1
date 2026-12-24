'use client'

import { RefreshCw, Search, ShieldCheck, Users } from 'lucide-react'
import { useState } from 'react'
import Skeleton from 'react-loading-skeleton'

import {
  ROLE_BADGE_CLASSES,
  ROLE_LABELS,
} from '@/components/admin/admin-constants'
import {
  GlassButton,
  GlassCard,
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
  GlassInput,
  GlassSelect,
  GlassTabs,
} from '@/components/liquid-glass'
import { useAdminUsers, useUpdateUserRoleMutation } from '@/hooks/use-admin'
import { useAuth } from '@/hooks/use-auth'
import type { User, UserRole } from '@/lib/types'
import { getApiErrorMessage } from '@/utils/api-error'

const ROLE_TABS = [
  { value: 'all', label: 'Все' },
  { value: 'applicant', label: 'Заявители' },
  { value: 'executor', label: 'Исполнители' },
  { value: 'admin', label: 'Администраторы' },
] as const

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'applicant', label: 'Заявитель' },
  { value: 'executor', label: 'Исполнитель' },
  { value: 'admin', label: 'Администратор' },
]

export function AdminUsersTab() {
  const auth = useAuth()
  const [roleFilter, setRoleFilter] =
    useState<(typeof ROLE_TABS)[number]['value']>('all')
  const [search, setSearch] = useState('')
  const [pendingRoleChange, setPendingRoleChange] = useState<{
    user: User
    role: UserRole
  } | null>(null)
  const [notice, setNotice] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const usersQuery = useAdminUsers(roleFilter, true)
  const updateRole = useUpdateUserRoleMutation()

  const applyRoleChange = async (user: User, nextRole: UserRole) => {
    setNotice(null)
    try {
      await updateRole.mutateAsync({ id: user.id, role: nextRole })
      setNotice({
        type: 'success',
        text: `Роль пользователя ${user.email} изменена на «${ROLE_LABELS[nextRole]}»`,
      })
      setPendingRoleChange(null)
    } catch (error) {
      setNotice({
        type: 'error',
        text: getApiErrorMessage(error, 'Не удалось изменить роль'),
      })
    }
  }

  const normalizedSearch = search.trim().toLowerCase()
  const visibleUsers = (usersQuery.data ?? []).filter((user) => {
    if (!normalizedSearch) return true
    return (
      user.email.toLowerCase().includes(normalizedSearch) ||
      String(user.id).includes(normalizedSearch)
    )
  })

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <div
          className={
            notice.type === 'error'
              ? 'form-error-block py-3'
              : 'rounded-2xl bg-emerald-500/12 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300'
          }
        >
          {notice.text}
        </div>
      )}

      <GlassCard className="p-4 sm:p-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="pb-1">
              <GlassTabs
                aria-label="Фильтр пользователей по роли"
                value={roleFilter}
                onValueChange={setRoleFilter}
                options={ROLE_TABS}
                className="w-fit max-w-full"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <GlassInput
                value={search}
                onValueChange={setSearch}
                placeholder="Поиск по email или ID..."
                start={<Search size={15} />}
                clearLabel="Очистить поиск"
                className="w-64 max-w-full"
              />
              <GlassButton
                size="sm"
                icon={<RefreshCw size={14} />}
                iconPosition="start"
                onClick={() => void usersQuery.refetch()}
                disabled={usersQuery.isFetching}
              >
                Обновить
              </GlassButton>
            </div>
          </div>
        </div>
      </GlassCard>

      {usersQuery.isLoading ? (
        <GlassCard className="p-6">
          <Skeleton
            count={6}
            height={52}
            borderRadius={14}
            baseColor="rgba(120, 130, 160, .14)"
          />
        </GlassCard>
      ) : usersQuery.isError ? (
        <GlassCard className="form-error-block">
          {getApiErrorMessage(
            usersQuery.error,
            'Не удалось загрузить пользователей',
          )}
        </GlassCard>
      ) : visibleUsers.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <div className="bg-primary/10 text-primary mx-auto mb-4 grid size-14 place-items-center rounded-full">
            <Users />
          </div>
          <h3 className="text-lg font-semibold">Пользователи не найдены</h3>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Измените фильтр по роли или поисковый запрос.
          </p>
        </GlassCard>
      ) : (
        <div className="flex flex-col gap-3">
          {visibleUsers.map((user) => {
            const isSelf = auth.user?.id === user.id
            const initials = user.email.slice(0, 2).toUpperCase()

            return (
              <GlassCard
                key={user.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-semibold text-white shadow-sm">
                    {initials}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-neutral-900 dark:text-white">
                        {user.email}
                      </span>
                      {isSelf && (
                        <span className="rounded-full bg-indigo-500/12 px-2 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                          Это вы
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                      <span className="tabular-nums">ID #{user.id}</span>
                      <span>·</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${ROLE_BADGE_CLASSES[user.role]}`}
                      >
                        {user.role === 'admin' && <ShieldCheck size={12} />}
                        {ROLE_LABELS[user.role]}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="w-full sm:w-56">
                  <GlassSelect
                    label={<span className="sr-only">Роль пользователя</span>}
                    value={user.role}
                    disabled={updateRole.isPending}
                    onValueChange={(value) => {
                      if (!value || value === user.role) return
                      const nextRole = value as UserRole
                      if (isSelf && nextRole !== 'admin') {
                        setPendingRoleChange({ user, role: nextRole })
                        return
                      }
                      void applyRoleChange(user, nextRole)
                    }}
                    options={ROLE_OPTIONS}
                    className="w-full"
                  />
                </div>
              </GlassCard>
            )
          })}
        </div>
      )}

      <GlassDialog
        alert
        open={pendingRoleChange !== null}
        onOpenChange={(open) => !open && setPendingRoleChange(null)}
      >
        <GlassDialogContent>
          <GlassDialogTitle>Снять права администратора?</GlassDialogTitle>
          <GlassDialogDescription>
            Вы меняете собственную роль на «
            {pendingRoleChange ? ROLE_LABELS[pendingRoleChange.role] : ''}».
            После этого доступ к админ-панели может быть потерян.
          </GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose>Отмена</GlassDialogClose>
            <GlassDialogClose
              variant="destructive"
              action={() =>
                pendingRoleChange
                  ? applyRoleChange(
                      pendingRoleChange.user,
                      pendingRoleChange.role,
                    )
                  : undefined
              }
            >
              Подтвердить
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  )
}
