import { prisma } from '@/lib/prisma'
import { ReportsClient } from './reports-client'

export default async function ReportsPage() {
  const [
    contactsByUrgency,
    contactsByType,
    dealsByStage,
    contractsByEstado,
    topContacts,
  ] = await Promise.all([
    prisma.contact.groupBy({ by: ['urgency'],  _count: { urgency: true } }),
    prisma.contact.groupBy({ by: ['type'],     _count: { type: true } }),

    prisma.deal.groupBy({
      by: ['stage'],
      _count: { stage: true },
      _sum:   { amount: true },
    }),

    prisma.contract.groupBy({
      by: ['estado'],
      _count: { estado: true },
      _sum:   { monto: true },
    }),

    // Contacts with most deals
    prisma.contact.findMany({
      select: {
        id: true, institution: true, city: true, urgency: true,
        _count: { select: { deals: true, activities: true } },
      },
      orderBy: { deals: { _count: 'desc' } },
      take: 8,
    }),
  ])

  return (
    <ReportsClient
      contactsByUrgency={contactsByUrgency.map(r => ({ label: r.urgency, count: r._count.urgency }))}
      contactsByType={contactsByType.map(r => ({ label: r.type, count: r._count.type }))}
      dealsByStage={dealsByStage.map(r => ({ stage: r.stage, count: r._count.stage, value: r._sum.amount ?? 0 }))}
      contractsByEstado={contractsByEstado.map(r => ({ estado: r.estado, count: r._count.estado, monto: r._sum.monto ?? 0 }))}
      topContacts={topContacts.map(c => ({
        id: c.id, institution: c.institution, city: c.city,
        urgency: c.urgency, deals: c._count.deals, activities: c._count.activities,
      }))}
    />
  )
}
