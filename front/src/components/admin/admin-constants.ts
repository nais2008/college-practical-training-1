import type { TicketPriority, TicketStatus, UserRole } from '@/lib/types'

export const ROLE_LABELS: Record<UserRole, string> = {
  applicant: 'Заявитель',
  executor: 'Исполнитель',
  admin: 'Администратор',
}

export const ROLE_BADGE_CLASSES: Record<UserRole, string> = {
  applicant: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  executor: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  admin: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
}

export const ALLOWED_STATUS_TRANSITIONS: Record<TicketStatus, TicketStatus[]> =
  {
    new: ['in_work', 'rejected'],
    in_work: ['checking', 'rejected'],
    checking: ['in_work', 'closed', 'rejected'],
    closed: [],
    rejected: [],
  }

export const PRIORITY_OPTIONS: { value: TicketPriority; label: string }[] = [
  { value: 'low', label: 'Низкий' },
  { value: 'medium', label: 'Средний' },
  { value: 'high', label: 'Высокий' },
  { value: 'critical', label: 'Критический' },
]

export const PRIORITY_BADGE_CLASSES: Record<TicketPriority, string> = {
  low: 'bg-neutral-500/12 text-neutral-600 dark:text-neutral-300',
  medium: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  high: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  critical: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
}

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  'auth.register': 'Регистрация',
  'auth.login': 'Вход в систему',
  'auth.logout': 'Выход из системы',
  'auth.account_updated': 'Обновление профиля',
  'auth.role_updated': 'Изменение роли',
  'category.created': 'Создана категория',
  'category.updated': 'Обновлена категория',
  'category.deleted': 'Удалена категория',
  'tag.created': 'Создан тег',
  'tag.updated': 'Обновлён тег',
  'tag.deleted': 'Удалён тег',
  'ticket.created': 'Создана заявка',
  'ticket.updated': 'Обновлена заявка',
  'ticket.status_changed': 'Изменён статус заявки',
  'ticket.priority_changed': 'Изменён приоритет заявки',
  'ticket.taken': 'Заявка взята в работу',
  'ticket.executor_assigned': 'Назначен исполнитель',
  'ticket.image_updated': 'Обновлено изображение',
  'ticket.image_deleted': 'Удалено изображение',
  'ticket.attachments_added': 'Добавлены вложения',
  'ticket.attachment_deleted': 'Удалено вложение',
}

export const AUDIT_ENTITY_LABELS: Record<string, string> = {
  user: 'Пользователь',
  ticket: 'Заявка',
  category: 'Категория',
  tag: 'Тег',
}
