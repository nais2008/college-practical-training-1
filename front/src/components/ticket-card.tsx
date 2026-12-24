import { ArrowUpRight, Clock3, UserRound } from 'lucide-react'
import Link from 'next/link'

import { ROUTES } from '@/config/routes'
import { GlassBadge, GlassButton, GlassCard } from '@/components/liquid-glass'
import type { Ticket } from '@/lib/types'

import styles from './ticket-card.module.scss'

export const statusLabels = {
  new: 'Новая',
  in_work: 'В работе',
  checking: 'На проверке',
  closed: 'Закрыта',
  rejected: 'Отклонена',
} as const

export const priorityLabels = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
  critical: 'Критический',
} as const

const statusClass = {
  new: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  in_work: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  checking: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  closed: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  rejected: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
} as const

export function TicketStatusBadge({ status }: { status: Ticket['status'] }) {
  return (
    <GlassBadge
      className={`px-3 py-1.5 text-xs ${statusClass[status]}`}
      tint={0.88}
    >
      {statusLabels[status]}
    </GlassBadge>
  )
}

export function TicketCard({ ticket }: { ticket: Ticket }) {
  return (
    <GlassCard className={`${styles.card} relative flex h-full flex-col p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="mb-2 text-xs font-semibold tracking-[0.12em] text-neutral-400 uppercase">
            SD-{ticket.id}
          </div>
          <h2 className="text-lg leading-tight font-semibold tracking-tight">
            {ticket.name}
          </h2>
        </div>
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${statusClass[ticket.status]}`}
        >
          {statusLabels[ticket.status]}
        </span>
      </div>
      <p
        className={`${styles.lineClamp} mt-3 min-h-10 text-sm leading-5 text-neutral-500 dark:text-neutral-400`}
      >
        {ticket.text}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <span className="rounded-full bg-black/5 px-2.5 py-1 text-xs font-semibold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
          {ticket.category.name}
        </span>
        <span className="rounded-full bg-black/5 px-2.5 py-1 text-xs font-semibold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
          Приоритет: {priorityLabels[ticket.priority]}
        </span>
        {ticket.tags.slice(0, 2).map((tag) => (
          <span
            key={tag.id}
            className="bg-primary/10 text-primary rounded-full px-2.5 py-1 text-xs font-semibold"
          >
            #{tag.name}
          </span>
        ))}
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-black/8 pt-4 dark:border-white/10">
        <div className="flex flex-col gap-1 text-xs text-neutral-500 dark:text-neutral-400">
          <span className="flex items-center gap-1.5">
            <Clock3 size={13} />
            {new Date(ticket.created_at).toLocaleDateString('ru-RU')}
          </span>
          <span className="flex items-center gap-1.5">
            <UserRound size={13} />
            {ticket.executor_email ?? 'Не назначен'}
          </span>
        </div>
        <GlassButton asChild size="sm" icon={<ArrowUpRight size={15} />}>
          <Link href={ROUTES.TICKET.create(ticket.id)}>Открыть</Link>
        </GlassButton>
      </div>
    </GlassCard>
  )
}
