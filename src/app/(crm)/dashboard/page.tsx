import { getScopedPrisma } from '@/lib/prisma-rls'
import { DashboardClient } from './dashboard-client'

export default async function DashboardPage() {
  const { db } = await getScopedPrisma()
  const now = new Date()
  const weekAgo = new Date(now.getTime() - 7 * 86400000)
  const in7  = new Date(now.getTime() + 7 * 86400000)
  const in60 = new Date(now.getTime() + 60 * 86400000)

  const [contactCount, deals, contracts, recentActivities, urgencyCounts, followUps] =
    await Promise.all([
      db.contact.count(),

      db.deal.findMany({
        include: { contact: { select: { institution: true, city: true } } },
        orderBy: { amount: 'desc' },
      }),

      db.contract.findMany({
        where: { fechaVence: { lte: in60 }, estado: { not: 'Cancelado' } },
        include: { contact: { select: { institution: true } } },
        orderBy: { fechaVence: 'asc' },
        take: 5,
      }),

      db.activity.findMany({
        where: { date: { gte: weekAgo } },
        include: { contact: { select: { id: true, institution: true } } },
        orderBy: { date: 'desc' },
        take: 6,
      }),

      db.contact.groupBy({ by: ['urgency'], _count: { urgency: true } }),

      db.contact.findMany({
        where: { nextFollowUp: { not: null, lte: in7 } },
        select: { id: true, institution: true, city: true, nextFollowUp: true, urgency: true },
        orderBy: { nextFollowUp: 'asc' },
        take: 10,
      }),
    ])

  const activeDeals = deals.filter(d => d.stage !== 'won' && d.stage !== 'lost')
  const pipelineValue = activeDeals.reduce((s, d) => s + d.amount, 0)
  const weightedValue = activeDeals.reduce((s, d) => s + d.amount * d.probability / 100, 0)
  const hotContacts = urgencyCounts.find(u => u.urgency === 'caliente')?._count.urgency ?? 0

  const stageCounts = ['prospect', 'qualified', 'proposal', 'negotiation'].map(stage => ({
    stage,
    count: deals.filter(d => d.stage === stage).length,
    value: deals.filter(d => d.stage === stage).reduce((s, d) => s + d.amount, 0),
  }))

  return (
    <DashboardClient
      contactCount={contactCount}
      hotContacts={hotContacts}
      pipelineValue={pipelineValue}
      weightedValue={weightedValue}
      activeDeals={activeDeals.length}
      stageCounts={stageCounts}
      contracts={contracts.map(c => ({
        id:            c.id,
        numero:        c.numero,
        estado:        c.estado,
        fechaVence:    c.fechaVence.toISOString().split('T')[0],
        monto:         c.monto,
        moneda:        c.moneda,
        clienteNombre: c.contact.institution,
      }))}
      activities={recentActivities.map(a => ({
        id:          a.id,
        type:        a.type,
        date:        a.date.toISOString(),
        notes:       a.notes,
        institution: a.contact.institution,
        contactId:   a.contact.id,
      }))}
      followUps={followUps.map(f => ({
        id:          f.id,
        institution: f.institution,
        city:        f.city,
        urgency:     f.urgency,
        nextFollowUp: f.nextFollowUp!.toISOString().split('T')[0],
      }))}
    />
  )
}
