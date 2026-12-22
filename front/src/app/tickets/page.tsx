'use client'

import { Plus, SlidersHorizontal, Ticket as TicketIcon } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import Skeleton from 'react-loading-skeleton'

import { ROUTES } from '@/config/routes'
import { useCategories } from '@/hooks/use-catalog'
import { useTickets } from '@/hooks/use-tickets'
import ProtectedLayout from '@/layouts/protected-layout'
import { TicketCard } from '@/components/ticket-card'
import {
  GlassButton,
  GlassCard,
  GlassSelect,
  GlassTabs,
} from '@/components/liquid-glass'
import { getApiErrorMessage } from '@/utils/api-error'

const statusOptions = [
  { value: 'all', label: 'Все' },
  { value: 'new', label: 'Новые' },
  { value: 'in_work', label: 'В работе' },
  { value: 'checking', label: 'На проверке' },
  { value: 'closed', label: 'Закрытые' },
  { value: 'rejected', label: 'Отклонённые' },
] as const

export default function TicketsPage() {
  const [status, setStatus] =
    useState<(typeof statusOptions)[number]['value']>('all')
  const [priority, setPriority] = useState('all')
  const [category, setCategory] = useState('all')
  const categories = useCategories()
  const tickets = useTickets({ status, priority, category_id: category })

  return (
    <ProtectedLayout>
      <section className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <div className="section-kicker">
            <TicketIcon size={16} /> Рабочая очередь
          </div>
          <h1 className="page-title">Заявки</h1>
          <p className="page-subtitle">
            Все обращения команды — от новой заявки до закрытия.
          </p>
        </div>
        <GlassButton
          asChild
          material="tinted"
          className="bg-primary text-white"
          icon={<Plus size={18} />}
        >
          <Link href={ROUTES.NEW_TICKET.create()}>Создать заявку</Link>
        </GlassButton>
      </section>
      <GlassCard className="mb-7 p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
          <SlidersHorizontal size={16} className="text-primary" /> Фильтры
        </div>
        <div className="flex flex-col gap-4">
          <GlassTabs
            aria-label="Фильтр по статусу"
            value={status}
            onValueChange={setStatus}
            options={statusOptions}
            className="w-fit max-w-full overflow-x-auto"
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <GlassSelect
              label="Приоритет"
              value={priority}
              onValueChange={(value) => setPriority(value ?? 'all')}
              options={[
                { value: 'all', label: 'Любой приоритет' },
                { value: 'low', label: 'Низкий' },
                { value: 'medium', label: 'Средний' },
                { value: 'high', label: 'Высокий' },
                { value: 'critical', label: 'Критический' },
              ]}
              className="w-full"
            />
            <GlassSelect
              label="Категория"
              value={category}
              onValueChange={(value) => setCategory(value ?? 'all')}
              options={[
                { value: 'all', label: 'Все категории' },
                ...(categories.data ?? []).map((item) => ({
                  value: String(item.id),
                  label: item.name,
                })),
              ]}
              className="w-full"
            />
          </div>
        </div>
      </GlassCard>
      {tickets.isLoading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <GlassCard key={index} className="p-5">
              <Skeleton
                count={6}
                borderRadius={10}
                baseColor="rgba(120, 130, 160, .14)"
              />
            </GlassCard>
          ))}
        </div>
      ) : tickets.isError ? (
        <GlassCard className="form-error-block">
          {getApiErrorMessage(tickets.error, 'Не удалось загрузить заявки')}
        </GlassCard>
      ) : tickets.data?.length ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {tickets.data.map((ticket) => (
            <TicketCard key={ticket.id} ticket={ticket} />
          ))}
        </div>
      ) : (
        <GlassCard className="p-12 text-center">
          <div className="bg-primary/10 text-primary mx-auto mb-4 grid size-14 place-items-center rounded-full">
            <TicketIcon />
          </div>
          <h2 className="text-xl font-semibold">Заявок пока нет</h2>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
            Создайте первую заявку или измените фильтры.
          </p>
        </GlassCard>
      )}
    </ProtectedLayout>
  )
}
