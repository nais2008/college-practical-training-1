export type UserRole = 'applicant' | 'executor' | 'admin'

export type User = {
  id: number
  email: string
  role: UserRole
  avatar: string | null
}

export type Category = {
  id: number
  name: string
  description: string | null
}

export type Tag = {
  id: number
  name: string
}

export type TicketStatus =
  'new' | 'in_work' | 'checking' | 'closed' | 'rejected'
export type TicketPriority = 'low' | 'medium' | 'high' | 'critical'

export type Attachment = {
  id: number
  filename: string
  content_type: string | null
  size: number
  created_at: string
}

export type HistoryEntry = {
  id: number
  action: string
  old_value: string | null
  new_value: string | null
  created_at: string
  account_id: number
  email: string
}

export type Ticket = {
  id: number
  name: string
  text: string
  status: TicketStatus
  priority: TicketPriority
  image_path: string | null
  category: Category
  tags: Tag[]
  author_id: number
  author_email: string
  executor_id: number | null
  executor_email: string | null
  attachments: Attachment[]
  history: HistoryEntry[]
  created_at: string
  updated_at: string
}

export type AuditLog = {
  id: number
  user_id: number | null
  action: string
  entity_type: string | null
  entity_id: number | null
  description: string
  details: Record<string, unknown> | null
  ip_address: string | null
  user_agent: string | null
  created_at: string
}

export type AuditMeta = {
  total: number
  limit: number
  offset: number
}

export type AuditListResponse = {
  status: string
  data: AuditLog[]
  meta: AuditMeta
}
