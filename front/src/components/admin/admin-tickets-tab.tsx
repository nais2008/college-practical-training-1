'use client'

import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Edit3,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Ticket as TicketIcon,
  UserPlus,
} from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import Skeleton from 'react-loading-skeleton'

import {
  ALLOWED_STATUS_TRANSITIONS,
  PRIORITY_BADGE_CLASSES,
  PRIORITY_OPTIONS,
} from '@/components/admin/admin-constants'
import {
  FormField,
  FormInput,
  TextAreaField,
} from '@/components/form-primitives'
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
import {
  priorityLabels,
  statusLabels,
  TicketStatusBadge,
} from '@/components/ticket-card'
import { ROUTES } from '@/config/routes'
import { useAdminTicketMutations, useAdminUsers } from '@/hooks/use-admin'
import { useCategories, useTags } from '@/hooks/use-catalog'
import { useTickets } from '@/hooks/use-tickets'
import type { Ticket, TicketPriority, TicketStatus } from '@/lib/types'
import { getApiErrorMessage } from '@/utils/api-error'
import { formatDate } from '@/utils/format'

const STATUS_TABS = [
  { value: 'all', label: 'Все' },
  { value: 'new', label: 'Новые' },
  { value: 'in_work', label: 'В работе' },
  { value: 'checking', label: 'На проверке' },
  { value: 'closed', label: 'Закрытые' },
  { value: 'rejected', label: 'Отклонённые' },
] as const

const PAGE_LIMIT = 20

export function AdminTicketsTab() {
  const [status, setStatus] =
    useState<(typeof STATUS_TABS)[number]['value']>('all')
  const [priority, setPriority] = useState('all')
  const [category, setCategory] = useState('all')
  const [executorFilter, setExecutorFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [offset, setOffset] = useState(0)

  const [notice, setNotice] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null)

  const categories = useCategories()
  const tags = useTags()
  const executorsQuery = useAdminUsers('executor', true)
  const ticketsQuery = useTickets({
    status,
    priority,
    category_id: category,
    executor_id: executorFilter,
    limit: PAGE_LIMIT,
    offset,
  })
  const mutations = useAdminTicketMutations()

  const runAction = async (
    action: () => Promise<unknown>,
    successText: string,
  ) => {
    setNotice(null)
    try {
      await action()
      setNotice({ type: 'success', text: successText })
    } catch (error) {
      setNotice({
        type: 'error',
        text: getApiErrorMessage(error, 'Не удалось выполнить действие'),
      })
    }
  }

  const normalizedSearch = search.trim().toLowerCase()
  const visibleTickets = (ticketsQuery.data ?? []).filter((ticket) => {
    if (!normalizedSearch) return true
    return (
      String(ticket.id).includes(normalizedSearch) ||
      `sd-${ticket.id}`.includes(normalizedSearch) ||
      ticket.name.toLowerCase().includes(normalizedSearch) ||
      ticket.author_email.toLowerCase().includes(normalizedSearch) ||
      (ticket.executor_email ?? '').toLowerCase().includes(normalizedSearch)
    )
  })

  const executors = executorsQuery.data ?? []
  const hasPrev = offset > 0
  const hasNext = (ticketsQuery.data?.length ?? 0) === PAGE_LIMIT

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
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <SlidersHorizontal size={16} className="text-primary" />
            Фильтры заявок
          </div>

          <GlassButton
            size="sm"
            icon={<RefreshCw size={14} />}
            iconPosition="start"
            onClick={() => void ticketsQuery.refetch()}
            disabled={ticketsQuery.isFetching}
          >
            Обновить
          </GlassButton>
        </div>

        <div className="flex flex-col gap-4">
          <div className="pb-1">
            <GlassTabs
              aria-label="Фильтр заявок по статусу"
              value={status}
              onValueChange={(next) => {
                setStatus(next)
                setOffset(0)
              }}
              options={STATUS_TABS}
              className="w-fit max-w-full"
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-neutral-900 dark:text-white">
                Поиск на странице
              </span>
              <GlassInput
                value={search}
                onValueChange={setSearch}
                placeholder="ID, тема или email..."
                start={<Search size={15} />}
                clearLabel="Очистить поиск"
                className="h-12 w-full"
              />
            </div>

            <GlassSelect
              label="Приоритет"
              value={priority}
              onValueChange={(value) => {
                setPriority(value ?? 'all')
                setOffset(0)
              }}
              options={[
                { value: 'all', label: 'Любой приоритет' },
                ...PRIORITY_OPTIONS,
              ]}
              className="w-full"
            />

            <GlassSelect
              label="Категория"
              value={category}
              onValueChange={(value) => {
                setCategory(value ?? 'all')
                setOffset(0)
              }}
              options={[
                { value: 'all', label: 'Все категории' },
                ...(categories.data ?? []).map((item) => ({
                  value: String(item.id),
                  label: item.name,
                })),
              ]}
              className="w-full"
            />

            <GlassSelect
              label="Исполнитель"
              value={executorFilter}
              onValueChange={(value) => {
                setExecutorFilter(value ?? 'all')
                setOffset(0)
              }}
              options={[
                { value: 'all', label: 'Все исполнители' },
                ...executors.map((user) => ({
                  value: String(user.id),
                  label: user.email,
                })),
              ]}
              className="w-full"
            />
          </div>
        </div>
      </GlassCard>

      {ticketsQuery.isLoading ? (
        <div className="flex flex-col gap-4">
          {Array.from({ length: 4 }, (_, index) => (
            <GlassCard key={index} className="p-5">
              <Skeleton
                count={3}
                borderRadius={10}
                baseColor="rgba(120, 130, 160, .14)"
              />
            </GlassCard>
          ))}
        </div>
      ) : ticketsQuery.isError ? (
        <GlassCard className="form-error-block">
          {getApiErrorMessage(
            ticketsQuery.error,
            'Не удалось загрузить заявки',
          )}
        </GlassCard>
      ) : visibleTickets.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <div className="bg-primary/10 text-primary mx-auto mb-4 grid size-14 place-items-center rounded-full">
            <TicketIcon />
          </div>
          <h3 className="text-lg font-semibold">Заявки не найдены</h3>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Попробуйте изменить фильтры или поисковый запрос.
          </p>
        </GlassCard>
      ) : (
        <div className="flex flex-col gap-4">
          {visibleTickets.map((ticket) => {
            const canAssign = ticket.status === 'new' && !ticket.executor_id
            const nextStatuses = ALLOWED_STATUS_TRANSITIONS[ticket.status]

            return (
              <GlassCard key={ticket.id} className="p-5">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold tracking-[0.12em] text-neutral-400 uppercase">
                          SD-{ticket.id}
                        </span>
                        <TicketStatusBadge status={ticket.status} />
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${PRIORITY_BADGE_CLASSES[ticket.priority]}`}
                        >
                          {priorityLabels[ticket.priority]}
                        </span>
                        <span className="rounded-full bg-black/5 px-2.5 py-1 text-xs font-semibold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                          {ticket.category.name}
                        </span>
                        {ticket.tags.map((tag) => (
                          <span
                            key={tag.id}
                            className="bg-primary/10 text-primary rounded-full px-2.5 py-1 text-xs font-semibold"
                          >
                            #{tag.name}
                          </span>
                        ))}
                      </div>

                      <h3 className="text-lg font-semibold tracking-tight break-words text-neutral-900 dark:text-white">
                        {ticket.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-sm text-neutral-500 dark:text-neutral-400">
                        {ticket.text}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                        <span>
                          Автор:{' '}
                          <strong className="font-medium text-neutral-700 dark:text-neutral-200">
                            {ticket.author_email}
                          </strong>
                        </span>
                        <span>
                          Исполнитель:{' '}
                          <strong className="font-medium text-neutral-700 dark:text-neutral-200">
                            {ticket.executor_email ?? 'Не назначен'}
                          </strong>
                        </span>
                        <span>
                          Создана: {formatDate(ticket.created_at, true)}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <GlassButton
                        size="sm"
                        icon={<Edit3 size={14} />}
                        iconPosition="start"
                        onClick={() => setEditingTicket(ticket)}
                      >
                        Изменить
                      </GlassButton>
                      <GlassButton
                        asChild
                        size="sm"
                        icon={<ArrowUpRight size={14} />}
                      >
                        <Link href={ROUTES.TICKET.create(ticket.id)}>
                          Открыть
                        </Link>
                      </GlassButton>
                    </div>
                  </div>

                  <div className="grid gap-3 border-t border-black/8 pt-4 md:grid-cols-3 dark:border-white/10">
                    <GlassSelect
                      label="Приоритет"
                      value={ticket.priority}
                      disabled={mutations.priority.isPending}
                      onValueChange={(value) => {
                        if (!value || value === ticket.priority) return
                        void runAction(
                          () =>
                            mutations.priority.mutateAsync({
                              id: ticket.id,
                              priority: value as TicketPriority,
                            }),
                          `Приоритет заявки SD-${ticket.id} обновлён`,
                        )
                      }}
                      options={PRIORITY_OPTIONS}
                      className="w-full"
                    />

                    <GlassSelect
                      label="Смена статуса"
                      value={null}
                      disabled={
                        nextStatuses.length === 0 || mutations.status.isPending
                      }
                      placeholder={
                        nextStatuses.length
                          ? 'Выберите статус'
                          : 'Финальный статус'
                      }
                      onValueChange={(value) => {
                        if (!value) return
                        void runAction(
                          () =>
                            mutations.status.mutateAsync({
                              id: ticket.id,
                              status: value as TicketStatus,
                            }),
                          `Статус заявки SD-${ticket.id} изменён на «${statusLabels[value as TicketStatus]}»`,
                        )
                      }}
                      options={nextStatuses.map((item) => ({
                        value: item,
                        label: statusLabels[item],
                      }))}
                      className="w-full"
                    />

                    <GlassSelect
                      label={
                        <span className="inline-flex items-center gap-1.5">
                          <UserPlus size={14} />
                          Назначить исполнителя
                        </span>
                      }
                      value={
                        ticket.executor_id ? String(ticket.executor_id) : null
                      }
                      disabled={
                        !canAssign ||
                        executors.length === 0 ||
                        mutations.assign.isPending
                      }
                      placeholder={
                        canAssign
                          ? executors.length
                            ? 'Выберите исполнителя'
                            : 'Нет исполнителей'
                          : 'Недоступно'
                      }
                      onValueChange={(value) => {
                        if (!value || !canAssign) return
                        void runAction(
                          () =>
                            mutations.assign.mutateAsync({
                              id: ticket.id,
                              executorId: Number(value),
                            }),
                          `Исполнитель назначен на заявку SD-${ticket.id}`,
                        )
                      }}
                      options={executors.map((user) => ({
                        value: String(user.id),
                        label: user.email,
                      }))}
                      className="w-full"
                    />
                  </div>
                </div>
              </GlassCard>
            )
          })}
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-neutral-500 dark:text-neutral-400">
          Страница {Math.floor(offset / PAGE_LIMIT) + 1} · Показано:{' '}
          {visibleTickets.length}
        </span>

        <div className="flex items-center gap-2">
          <GlassButton
            size="sm"
            disabled={!hasPrev || ticketsQuery.isFetching}
            icon={<ChevronLeft size={14} />}
            iconPosition="start"
            onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_LIMIT))}
          >
            Назад
          </GlassButton>
          <GlassButton
            size="sm"
            disabled={!hasNext || ticketsQuery.isFetching}
            icon={<ChevronRight size={14} />}
            onClick={() => setOffset((prev) => prev + PAGE_LIMIT)}
          >
            Вперёд
          </GlassButton>
        </div>
      </div>

      {editingTicket && (
        <EditTicketDialog
          ticket={editingTicket}
          categories={categories.data ?? []}
          tags={tags.data ?? []}
          pending={mutations.edit.isPending}
          onClose={() => setEditingTicket(null)}
          onSubmit={async (params) => {
            await mutations.edit.mutateAsync({ id: editingTicket.id, params })
            setNotice({
              type: 'success',
              text: `Заявка SD-${editingTicket.id} обновлена`,
            })
            setEditingTicket(null)
          }}
        />
      )}
    </div>
  )
}

function EditTicketDialog({
  ticket,
  categories,
  tags,
  pending,
  onClose,
  onSubmit,
}: {
  ticket: Ticket
  categories: { id: number; name: string }[]
  tags: { id: number; name: string }[]
  pending: boolean
  onClose: () => void
  onSubmit: (params: {
    name: string
    text: string
    category_id: number
    tag_ids: number[]
  }) => Promise<void>
}) {
  const [name, setName] = useState(ticket.name)
  const [text, setText] = useState(ticket.text)
  const [categoryId, setCategoryId] = useState(String(ticket.category.id))
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>(
    ticket.tags.map((tag) => tag.id),
  )
  const [error, setError] = useState('')

  const toggleTag = (tagId: number) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : [...prev, tagId],
    )
  }

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    const trimmedName = name.trim()
    const trimmedText = text.trim()

    if (!trimmedName) {
      setError('Укажите тему заявки')
      return
    }
    if (!trimmedText) {
      setError('Укажите описание заявки')
      return
    }

    try {
      await onSubmit({
        name: trimmedName,
        text: trimmedText,
        category_id: Number(categoryId),
        tag_ids: selectedTagIds,
      })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось сохранить изменения'))
    }
  }

  return (
    <GlassDialog open onOpenChange={(open) => !open && onClose()}>
      <GlassDialogContent className="w-[min(36rem,calc(100%-2rem))]">
        <GlassDialogTitle>Редактировать SD-{ticket.id}</GlassDialogTitle>
        <GlassDialogDescription>
          Изменение темы, описания, категории и тегов заявки.
        </GlassDialogDescription>

        <form
          className="flex max-h-[65vh] flex-col gap-4 overflow-y-auto pr-1"
          onSubmit={handleSave}
        >
          {error && <div className="form-error">{error}</div>}

          <FormField label="Тема">
            <FormInput
              value={name}
              onValueChange={setName}
              maxLength={200}
              clearLabel="Очистить тему"
              required
            />
          </FormField>

          <TextAreaField
            label="Описание"
            value={text}
            onChange={(event) => setText(event.target.value)}
            required
          />

          <GlassSelect
            label="Категория"
            value={categoryId}
            onValueChange={(value) => value && setCategoryId(value)}
            options={categories.map((cat) => ({
              value: String(cat.id),
              label: cat.name,
            }))}
            className="w-full"
          />

          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
              Теги
            </span>
            {tags.length ? (
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => {
                  const active = selectedTagIds.includes(tag.id)
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-primary text-white shadow-sm'
                          : 'bg-black/6 text-neutral-600 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-300 dark:hover:bg-white/15'
                      }`}
                    >
                      #{tag.name}
                    </button>
                  )
                })}
              </div>
            ) : (
              <p className="text-xs text-neutral-500">Тегов пока нет</p>
            )}
          </div>

          <GlassDialogFooter>
            <GlassDialogClose>Отмена</GlassDialogClose>
            <GlassDialogClose type="submit" variant="solid" disabled={pending}>
              {pending ? 'Сохранение...' : 'Сохранить'}
            </GlassDialogClose>
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  )
}
