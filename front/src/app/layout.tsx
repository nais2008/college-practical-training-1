import type { Metadata } from 'next'

import '@/app/globals.css'
import HeadProvider from '@/providers/HeadProvider'

export const metadata: Metadata = {
  title: 'Service Desk',
  description: 'Рабочее пространство заявок Service Desk',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ru" className="h-full antialiased">
      <meta name="apple-mobile-web-app-title" content="Service Desk" />
      <body className="flex min-h-full flex-col">
        <HeadProvider>{children}</HeadProvider>
      </body>
    </html>
  )
}
