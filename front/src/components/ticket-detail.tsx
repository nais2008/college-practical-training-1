'use client'

import {
  ArrowDownToLine,
  ArrowLeft,
  Check,
  Edit3,
  FileText,
  Paperclip,
  Play,
  Trash2,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import Skeleton from 'react-loading-skeleton'

import { ROUTES } from '@/config/routes'
import { useAuth } from '@/hooks/use-auth'
import {
  useTicket,
  useTicketActions,
  useUpdateTicketMutation,
} from '@/hooks/use-tickets'
import ProtectedLayout from '@/layouts/protected-layout'
import {
  FormField,
  FormInput,
  TextAreaField,
} from '@/components/form-primitives'
import {
  priorityLabels,
  statusLabels,
  TicketStatusBadge,
} from '@/components/ticket-card'
import {
  GlassButton,
  GlassCard,
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
  GlassSelect,
} from '@/components/liquid-glass'
import type { TicketStatus } from '@/lib/types'
import { getApiErrorMessage } from '@/utils/api-error'
import { formatBytes, formatDate } from '@/utils/format'
import { downloadAttachment } from '@/services/ticket.service'

const nextStatuses: Record<TicketStatus, TicketStatus[]> = {
  new: ['in_work', 'rejected'],
  in_work: ['checking', 'rejected'],
  checking: ['in_work', 'closed', 'rejected'],
  closed: [],
  rejected: [],
}

const historyLabels: Record<string, string> = {
  created: 'Заявка создана',
  status_changed: 'Изменён статус',
  priority_changed: 'Изменён приоритет',
  executor_assigned: 'Назначен исполнитель',
  name_changed: 'Изменена тема',
  text_changed: 'Изменено описание',
  category_changed: 'Изменена категория',
  tags_changed: 'Изменены теги',
  attachment_added: 'Добавлено вложение',
  attachment_deleted: 'Удалено вложение',
}

type EditValues = { name: string; text: string }

export default function TicketDetail({ ticketId }: { ticketId: number }) {
  const auth = useAuth()
  const ticketQuery = useTicket(ticketId)
  const actions = useTicketActions(ticketId)
  const editTicket = useUpdateTicketMutation(ticketId)
  const [editOpen, setEditOpen] = useState(false)
  const [actionError, setActionError] = useState('')
  const ticket = ticketQuery.data
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditValues>()

  useEffect(() => {
    if (ticket) reset({ name: ticket.name, text: ticket.text })
  }, [ticket, reset])

  const runAction = async (action: () => Promise<unknown>) => {
    setActionError('')
    try {
      await action()
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'Не удалось выполнить действие'))
    }
  }

  if (ticketQuery.isLoading) {
    return (
      <ProtectedLayout>
        <GlassCard className="p-8">
          <Skeleton
            count={12}
            borderRadius={10}
            baseColor="rgba(120, 130, 160, .14)"
          />
        </GlassCard>
      </ProtectedLayout>
    )
  }

  if (ticketQuery.isError || !ticket) {
    return (
      <ProtectedLayout>
        <GlassCard className="form-error-block">
          {getApiErrorMessage(ticketQuery.error, 'Заявка не найдена')}
        </GlassCard>
      </ProtectedLayout>
    )
  }

  const canEdit =
    auth.user?.role === 'applicant' && auth.user.id === ticket.author_id
  const canChangeStatus =
    auth.user?.role === 'executor' && auth.user.id === ticket.executor_id
  const canTake =
    auth.user?.role === 'executor' &&
    ticket.status === 'new' &&
    !ticket.executor_id

  const submitEdit = async (values: EditValues) => {
    setActionError('')
    try {
      await editTicket.mutateAsync(values)
      setEditOpen(false)
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'Не удалось сохранить заявку'))
    }
  }

  return (
    <ProtectedLayout>
      <div className="mb-6 flex items-center justify-between gap-3">
        <Link
          href={ROUTES.TICKETS.create()}
          className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
        >
          <ArrowLeft size={16} /> К заявкам
        </Link>
        <span className="text-xs font-bold tracking-[0.14em] text-neutral-400 uppercase">
          SD-{ticket.id}
        </span>
      </div>
      {actionError && (
        <div className="form-error-block mb-5">{actionError}</div>
      )}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(310px,.8fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <GlassCard className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <TicketStatusBadge status={ticket.status} />
                <h1 className="mt-5 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                  {ticket.name}
                </h1>
              </div>
              {canEdit && (
                <GlassButton
                  size="sm"
                  onClick={() => setEditOpen(true)}
                  icon={<Edit3 size={15} />}
                >
                  Редактировать
                </GlassButton>
              )}
            </div>
            <p className="mt-6 text-[15px] leading-7 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-neutral-600 dark:text-neutral-300">
              {ticket.text}
            </p>
            <div className="mt-7 flex flex-wrap gap-2">
              {ticket.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="bg-primary/10 text-primary rounded-full px-3 py-1.5 text-xs font-semibold"
                >
                  #{tag.name}
                </span>
              ))}
              <span className="rounded-full bg-black/5 px-3 py-1.5 text-xs font-semibold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                {ticket.category.name}
              </span>
            </div>
            <div className="mt-8 grid gap-4 border-t border-black/8 pt-5 text-sm sm:grid-cols-2 dark:border-white/10">
              <InfoItem label="Автор" value={ticket.author_email} />
              <InfoItem
                label="Исполнитель"
                value={ticket.executor_email ?? 'Не назначен'}
              />
              <InfoItem
                label="Создана"
                value={formatDate(ticket.created_at, true)}
              />
              <InfoItem
                label="Обновлена"
                value={formatDate(ticket.updated_at, true)}
              />
            </div>
          </GlassCard>
          <GlassCard className="p-6 sm:p-8">
            <h2 className="mb-5 text-xl font-semibold">
              Вложения{' '}
              <span className="text-sm font-medium text-neutral-400">
                ({ticket.attachments.length})
              </span>
            </h2>
            <div className="flex flex-col gap-3">
              {ticket.attachments.length ? (
                ticket.attachments.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center gap-3 rounded-2xl bg-black/4 px-4 py-3 dark:bg-white/6"
                  >
                    <FileText size={18} className="text-primary" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">
                        {file.filename}
                      </div>
                      <div className="text-xs text-neutral-500">
                        {formatBytes(file.size)}
                      </div>
                    </div>
                    <button
                      type="button"
                      title="Скачать"
                      onClick={() =>
                        void runAction(() =>
                          downloadAttachment(file.id, file.filename),
                        )
                      }
                      className="icon-button"
                    >
                      <ArrowDownToLine size={16} />
                    </button>
                    <button
                      type="button"
                      title="Удалить"
                      onClick={() =>
                        window.confirm('Удалить вложение?') &&
                        void runAction(() =>
                          actions.deleteAttachment.mutateAsync(file.id),
                        )
                      }
                      className="icon-button hover:text-rose-500"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))
              ) : (
                <div className="flex items-center gap-3 rounded-2xl border border-dashed border-black/10 px-4 py-5 text-sm text-neutral-500 dark:border-white/10">
                  <Paperclip size={17} />
                  Вложений нет
                </div>
              )}
            </div>
          </GlassCard>
          <GlassCard className="p-6 sm:p-8">
            <h2 className="mb-6 text-xl font-semibold">История изменений</h2>
            <div className="relative flex flex-col gap-5 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-black/10 dark:before:bg-white/10">
              {ticket.history.map((item) => (
                <div key={item.id} className="relative flex gap-4">
                  <span className="bg-primary relative z-10 mt-1.5 size-[15px] shrink-0 rounded-full border-4 border-white dark:border-[#282828]" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">
                      {historyLabels[item.action] ?? item.action}
                    </div>
                    <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      {item.email} · {formatDate(item.created_at, true)}
                    </div>
                    {(item.old_value || item.new_value) && (
                      <div className="mt-2 text-xs text-neutral-500">
                        {item.old_value ?? '—'}{' '}
                        <span className="px-1 text-neutral-300">→</span>{' '}
                        {item.new_value ?? '—'}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
        <aside className="flex min-w-0 flex-col gap-6">
          <GlassCard className="p-6">
            <h2 className="mb-5 text-lg font-semibold">Управление</h2>
            <div className="flex flex-col gap-4">
              <InfoItem
                label="Текущий приоритет"
                value={priorityLabels[ticket.priority]}
              />
              {canChangeStatus && (
                <GlassSelect
                  label="Перевести в"
                  value={null}
                  placeholder="Выберите следующий статус"
                  onValueChange={(value) =>
                    value &&
                    void runAction(() =>
                      actions.status.mutateAsync(value as TicketStatus),
                    )
                  }
                  options={nextStatuses[ticket.status].map((status) => ({
                    value: status,
                    label: statusLabels[status],
                  }))}
                  className="w-full"
                />
              )}
              {canTake && (
                <GlassButton
                  material="tinted"
                  className="bg-primary text-white"
                  onClick={() =>
                    void runAction(() => actions.take.mutateAsync())
                  }
                  icon={<Play size={16} />}
                >
                  Взять в работу
                </GlassButton>
              )}
            </div>
          </GlassCard>
          <GlassCard className="p-6">
            <h2 className="mb-4 text-lg font-semibold">Переходы статусов</h2>
            <div className="flex flex-col gap-2 text-sm text-neutral-500 dark:text-neutral-400">
              {(
                [
                  'new',
                  'in_work',
                  'checking',
                  'closed',
                  'rejected',
                ] as TicketStatus[]
              ).map((status) => (
                <Transition
                  key={status}
                  status={status}
                  current={ticket.status}
                />
              ))}
            </div>
          </GlassCard>
        </aside>
      </div>
      <GlassDialog open={editOpen} onOpenChange={setEditOpen}>
        <GlassDialogContent>
          <GlassDialogTitle>Редактировать заявку</GlassDialogTitle>
          <GlassDialogDescription>
            Изменения попадут в историю заявки.
          </GlassDialogDescription>
          <form
            className="mt-2 flex max-h-[60vh] flex-col gap-4 overflow-y-auto pr-1"
            onSubmit={handleSubmit(submitEdit)}
          >
            <FormField label="Тема" error={errors.name?.message}>
              <FormInput {...register('name', { required: 'Укажите тему' })} />
            </FormField>
            <TextAreaField
              label="Описание"
              {...register('text', { required: 'Добавьте описание' })}
              error={errors.text?.message}
            />
            <GlassDialogFooter>
              <GlassDialogClose>Отмена</GlassDialogClose>
              <GlassButton
                type="submit"
                material="tinted"
                className="bg-primary text-white"
                disabled={editTicket.isPending}
              >
                Сохранить
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>
    </ProtectedLayout>
  )
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="mb-1 text-xs font-medium text-neutral-400">{label}</div>
      <div className="truncate text-sm font-semibold">{value}</div>
    </div>
  )
}

function Transition({
  status,
  current,
}: {
  status: TicketStatus
  current: TicketStatus
}) {
  const active = status === current
  return (
    <div
      className={`flex items-center gap-2 ${active ? 'font-semibold text-neutral-900 dark:text-white' : ''}`}
    >
      {active ? (
        <Check size={15} className="text-emerald-500" />
      ) : (
        <span className="size-[15px]" />
      )}
      {statusLabels[status]}
    </div>
  )
}
