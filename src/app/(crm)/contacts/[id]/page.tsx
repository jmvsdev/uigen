import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { ContactDetailClient } from './contact-detail-client'

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const contact = await prisma.contact.findUnique({
    where: { id },
    include: {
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

  return (
    <ContactDetailClient
      contact={{
        ...contact,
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
