'use client'

import {
  FolderKanban,
  ScrollText,
  ShieldCheck,
  Ticket as TicketIcon,
  Users,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { AdminAuditTab } from '@/components/admin/admin-audit-tab'
import { AdminCatalogTab } from '@/components/admin/admin-catalog-tab'
import { AdminGuard } from '@/components/admin/admin-guard'
import { AdminTicketsTab } from '@/components/admin/admin-tickets-tab'
import { AdminUsersTab } from '@/components/admin/admin-users-tab'
import { GlassCard, GlassTabs } from '@/components/liquid-glass'
import { useAdminUsers, useAuditLogs } from '@/hooks/use-admin'
import { useCategories, useTags } from '@/hooks/use-catalog'
import { useTickets } from '@/hooks/use-tickets'
import ProtectedLayout from '@/layouts/protected-layout'

type AdminTab = 'tickets' | 'users' | 'catalog' | 'audit'

const ADMIN_TABS = [
  {
    value: 'tickets',
    label: 'Заявки',
    icon: <TicketIcon size={16} />,
  },
  {
    value: 'users',
    label: 'Пользователи',
    icon: <Users size={16} />,
  },
  {
    value: 'catalog',
    label: 'Категории и теги',
    icon: <FolderKanban size={16} />,
  },
  {
    value: 'audit',
    label: 'Аудит',
    icon: <ScrollText size={16} />,
  },
] as const

export function AdminPanel() {
  return (
    <ProtectedLayout>
      <AdminGuard>
        <AdminPanelContent />
      </AdminGuard>
    </ProtectedLayout>
  )
}

function AdminPanelContent() {
  const [tab, setTab] = useState<AdminTab>('tickets')

  const ticketsSummary = useTickets({ limit: 100, offset: 0 })
  const usersSummary = useAdminUsers('all', true)
  const categoriesSummary = useCategories()
  const tagsSummary = useTags()
  const auditSummary = useAuditLogs({ limit: 1, offset: 0 }, true)

  return (
    <div className="flex flex-col gap-7">
      <section>
        <div className="section-kicker">
          <ShieldCheck size={16} />
          Администрирование
        </div>
        <h1 className="page-title">Админ-панель</h1>
        <p className="page-subtitle">
          Управление заявками, ролями пользователей, категориями, тегами и
          журналом аудита.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Заявок (выборка)"
          value={
            ticketsSummary.data
              ? ticketsSummary.data.length === 100
                ? '100+'
                : String(ticketsSummary.data.length)
              : '—'
          }
          icon={<TicketIcon size={19} />}
          accent="bg-sky-500/12 text-sky-600 dark:text-sky-300"
          onClick={() => setTab('tickets')}
        />
        <StatCard
          label="Пользователей"
          value={usersSummary.data ? String(usersSummary.data.length) : '—'}
          icon={<Users size={19} />}
          accent="bg-indigo-500/12 text-indigo-600 dark:text-indigo-300"
          onClick={() => setTab('users')}
        />
        <StatCard
          label="Категории / Теги"
          value={
            categoriesSummary.data && tagsSummary.data
              ? `${categoriesSummary.data.length} / ${tagsSummary.data.length}`
              : '—'
          }
          icon={<FolderKanban size={19} />}
          accent="bg-violet-500/12 text-violet-600 dark:text-violet-300"
          onClick={() => setTab('catalog')}
        />
        <StatCard
          label="Событий аудита"
          value={auditSummary.data ? String(auditSummary.data.meta.total) : '—'}
          icon={<ScrollText size={19} />}
          accent="bg-emerald-500/12 text-emerald-600 dark:text-emerald-300"
          onClick={() => setTab('audit')}
        />
      </section>

      <div className="pb-1">
        <GlassTabs
          aria-label="Разделы админ-панели"
          value={tab}
          onValueChange={setTab}
          options={ADMIN_TABS}
          size="lg"
          className="w-fit max-w-full"
        />
      </div>

      <section>
        {tab === 'tickets' && <AdminTicketsTab />}
        {tab === 'users' && <AdminUsersTab />}
        {tab === 'catalog' && <AdminCatalogTab />}
        {tab === 'audit' && <AdminAuditTab />}
      </section>
    </div>
  )
}

function StatCard({
  label,
  value,
  icon,
  accent,
  onClick,
}: {
  label: string
  value: string
  icon: ReactNode
  accent: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="cursor-pointer rounded-[28px] text-left outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2"
    >
      <GlassCard className="flex items-center justify-between gap-4 p-5 transition-transform duration-150 hover:-translate-y-0.5">
        <div>
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {label}
          </p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-900 tabular-nums dark:text-white">
            {value}
          </p>
        </div>
        <div
          className={`grid size-11 shrink-0 place-items-center rounded-2xl ${accent}`}
        >
          {icon}
        </div>
      </GlassCard>
    </button>
  )
}
