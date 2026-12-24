import TicketDetail from '@/components/ticket-detail'

export const instant = false

export default async function TicketPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <TicketDetail ticketId={Number(id)} />
}
