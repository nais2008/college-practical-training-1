'use client'

import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  RefreshCw,
  ScrollText,
  SlidersHorizontal,
} from 'lucide-react'
import { useState } from 'react'
import Skeleton from 'react-loading-skeleton'

import {
  AUDIT_ACTION_LABELS,
  AUDIT_ENTITY_LABELS,
} from '@/components/admin/admin-constants'
import {
  GlassButton,
  GlassCard,
  GlassInput,
  GlassSelect,
} from '@/components/liquid-glass'
import { useAuditLogs } from '@/hooks/use-admin'
import { getApiErrorMessage } from '@/utils/api-error'
import { formatDate } from '@/utils/format'

const ENTITY_OPTIONS = [
  { value: 'all', label: 'Все сущности' },
  { value: 'user', label: 'Пользователи' },
  { value: 'ticket', label: 'Заявки' },
  { value: 'category', label: 'Категории' },
  { value: 'tag', label: 'Теги' },
]

const LIMIT_OPTIONS = [
  { value: '10', label: '10 на странице' },
  { value: '20', label: '20 на странице' },
  { value: '50', label: '50 на странице' },
  { value: '100', label: '100 на странице' },
]

const parsePositiveInt = (raw: string): number | undefined => {
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  if (!/^\d+$/.test(trimmed)) return undefined
  return Number(trimmed)
}

export function AdminAuditTab() {
  const [entityType, setEntityType] = useState('all')
  const [action, setAction] = useState('')
  const [userIdInput, setUserIdInput] = useState('')
  const [entityIdInput, setEntityIdInput] = useState('')
  const [limit, setLimit] = useState(20)
  const [offset, setOffset] = useState(0)

  const parsedUserId = parsePositiveInt(userIdInput)
  const parsedEntityId = parsePositiveInt(entityIdInput)
  const invalidUserId = userIdInput.trim() !== '' && parsedUserId === undefined
  const invalidEntityId =
    entityIdInput.trim() !== '' && parsedEntityId === undefined

  const auditQuery = useAuditLogs(
    {
      entity_type: entityType,
      action: action.trim() || undefined,
      user_id: parsedUserId,
      entity_id: parsedEntityId,
      limit,
      offset,
    },
    !invalidUserId && !invalidEntityId,
  )

  const items = auditQuery.data?.items ?? []
  const meta = auditQuery.data?.meta
  const total = meta?.total ?? 0
  const hasPrev = offset > 0
  const hasNext = offset + limit < total

  const resetFilters = () => {
    setEntityType('all')
    setAction('')
    setUserIdInput('')
    setEntityIdInput('')
    setOffset(0)
  }

  return (
    <div className="flex flex-col gap-5">
      <GlassCard className="p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <SlidersHorizontal size={16} className="text-primary" />
            Фильтры журнала аудита
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <GlassButton size="sm" onClick={resetFilters}>
              Сбросить
            </GlassButton>
            <GlassButton
              size="sm"
              icon={<RefreshCw size={14} />}
              iconPosition="start"
              onClick={() => void auditQuery.refetch()}
              disabled={
                auditQuery.isFetching || invalidUserId || invalidEntityId
              }
            >
              Обновить
            </GlassButton>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <GlassSelect
            label="Тип сущности"
            value={entityType}
            onValueChange={(value) => {
              setEntityType(value ?? 'all')
              setOffset(0)
            }}
            options={ENTITY_OPTIONS}
            className="w-full"
          />

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-neutral-900 dark:text-white">
              Действие (код)
            </span>
            <GlassInput
              value={action}
              onValueChange={(value) => {
                setAction(value)
                setOffset(0)
              }}
              placeholder="ticket.created"
              clearLabel="Очистить действие"
              className="h-12 w-full"
            />
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-neutral-900 dark:text-white">
              ID пользователя
            </span>
            <GlassInput
              value={userIdInput}
              onValueChange={(value) => {
                setUserIdInput(value)
                setOffset(0)
              }}
              placeholder="Например, 1"
              inputMode="numeric"
              clearLabel="Очистить ID пользователя"
              className="h-12 w-full"
            />
            {invalidUserId && (
              <span className="text-xs text-rose-500">Введите целое число</span>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-neutral-900 dark:text-white">
              ID сущности
            </span>
            <GlassInput
              value={entityIdInput}
              onValueChange={(value) => {
                setEntityIdInput(value)
                setOffset(0)
              }}
              placeholder="Например, 42"
              inputMode="numeric"
              clearLabel="Очистить ID сущности"
              className="h-12 w-full"
            />
            {invalidEntityId && (
              <span className="text-xs text-rose-500">Введите целое число</span>
            )}
          </div>

          <GlassSelect
            label="Записей"
            value={String(limit)}
            onValueChange={(value) => {
              if (!value) return
              setLimit(Number(value))
              setOffset(0)
            }}
            options={LIMIT_OPTIONS}
            className="w-full"
          />
        </div>
      </GlassCard>

      {auditQuery.isLoading ? (
        <GlassCard className="p-6">
          <Skeleton
            count={6}
            height={56}
            borderRadius={14}
            baseColor="rgba(120, 130, 160, .14)"
          />
        </GlassCard>
      ) : auditQuery.isError ? (
        <GlassCard className="form-error-block">
          {getApiErrorMessage(
            auditQuery.error,
            'Не удалось загрузить журнал аудита',
          )}
        </GlassCard>
      ) : items.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <div className="bg-primary/10 text-primary mx-auto mb-4 grid size-14 place-items-center rounded-full">
            <ScrollText />
          </div>
          <h3 className="text-lg font-semibold">Записи не найдены</h3>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            По заданным фильтрам событий аудита нет.
          </p>
        </GlassCard>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((log) => (
            <GlassCard key={log.id} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="bg-primary/10 text-primary rounded-full px-2.5 py-1 text-xs font-semibold">
                      {AUDIT_ACTION_LABELS[log.action] ?? log.action}
                    </span>
                    <code className="rounded-full bg-black/5 px-2.5 py-0.5 font-mono text-[11px] text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                      {log.action}
                    </code>
                    {log.entity_type && (
                      <span className="rounded-full bg-violet-500/12 px-2.5 py-0.5 text-xs font-medium text-violet-700 dark:text-violet-300">
                        {AUDIT_ENTITY_LABELS[log.entity_type] ??
                          log.entity_type}
                        {log.entity_id !== null ? ` #${log.entity_id}` : ''}
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-sm font-medium text-neutral-900 dark:text-white">
                    {log.description}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                    <span>
                      Пользователь:{' '}
                      <strong className="font-medium text-neutral-700 dark:text-neutral-200">
                        {log.user_id !== null ? `#${log.user_id}` : 'система'}
                      </strong>
                    </span>
                    {log.ip_address && <span>IP: {log.ip_address}</span>}
                    <span className="tabular-nums">Запись #{log.id}</span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                  <Clock3 size={13} />
                  {formatDate(log.created_at, true)}
                </div>
              </div>

              {log.details && Object.keys(log.details).length > 0 && (
                <details className="mt-3 border-t border-black/6 pt-2.5 dark:border-white/10">
                  <summary className="cursor-pointer text-xs font-semibold text-neutral-500 select-none hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white">
                    Подробности
                  </summary>
                  <pre className="mt-2 overflow-x-auto rounded-2xl bg-black/5 p-3 font-mono text-xs text-neutral-700 dark:bg-black/30 dark:text-neutral-300">
                    {JSON.stringify(log.details, null, 2)}
                  </pre>
                </details>
              )}
            </GlassCard>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-neutral-500 dark:text-neutral-400">
          {total > 0
            ? `Показано ${offset + 1}–${Math.min(offset + items.length, total)} из ${total}`
            : 'Всего записей: 0'}
        </span>

        <div className="flex items-center gap-2">
          <GlassButton
            size="sm"
            disabled={!hasPrev || auditQuery.isFetching}
            icon={<ChevronLeft size={14} />}
            iconPosition="start"
            onClick={() => setOffset((prev) => Math.max(0, prev - limit))}
          >
            Назад
          </GlassButton>
          <GlassButton
            size="sm"
            disabled={!hasNext || auditQuery.isFetching}
            icon={<ChevronRight size={14} />}
            onClick={() => setOffset((prev) => prev + limit)}
          >
            Вперёд
          </GlassButton>
        </div>
      </div>
    </div>
  )
}
