import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getScopedPrisma } from '@/lib/prisma-rls'
import { ContactDetailClient } from './contact-detail-client'

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { db, session } = await getScopedPrisma()

  const contact = await db.contact.findFirst({
    where: { id },
    include: {
      seller: { select: { id: true, name: true, email: true } },
      deals: {
        select: { id: true, stage: true, amount: true, probability: true, equipment: true, notes: true, closingDate: true },
        orderBy: { createdAt: 'desc' },
      },
      activities: {
        select: { id: true, type: true, date: true, notes: true },
        orderBy: { date: 'desc' },
      },
      contracts: {
        select: { id: true, numero: true, tipo: true, estado: true, monto: true, moneda: true, fechaVence: true },
        orderBy: { fechaVence: 'asc' },
      },
    },
  })

  if (!contact) notFound()

  // Only admins can reassign contacts — fetch active users for the dropdown
  const users = session.role === 'admin'
    ? await prisma.user.findMany({
        where: { isActive: true },
        select: { id: true, name: true, email: true },
        orderBy: { name: 'asc' },
      })
    : undefined

  return (
    <ContactDetailClient
      users={users}
      contact={{
        ...contact,
        nextFollowUp: contact.nextFollowUp?.toISOString().split('T')[0] ?? null,
        sellerId:     contact.sellerId,
        sellerName:   contact.seller?.name ?? contact.seller?.email ?? null,
        deals: contact.deals.map(d => ({
          ...d,
          closingDate: d.closingDate?.toISOString().split('T')[0] ?? null,
        })),
        contracts: contact.contracts.map(c => ({
          ...c,
          fechaVence: c.fechaVence.toISOString().split('T')[0],
        })),
      }}
    />
  )
}
