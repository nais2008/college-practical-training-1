import type { Metadata } from 'next'

import { AdminPanel } from '@/components/admin/admin-panel'

export const metadata: Metadata = {
  title: 'Админ-панель',
  description: 'Панель управления системой',
}

export default function Page() {
  return <AdminPanel />
}
