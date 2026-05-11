import { getScopedPrisma } from '@/lib/prisma-rls'
import { ReportsClient } from './reports-client'

export default async function ReportsPage() {
  const { db: prisma } = await getScopedPrisma()
  const now    = new Date()
  const in90   = new Date(now.getTime() + 90 * 86400000)
  const ago30  = new Date(now.getTime() - 30 * 86400000)
  const ago60  = new Date(now.getTime() - 60 * 86400000)

  const [
    contactsByUrgency,
    contactsByType,
    dealsByStage,
    contractsByEstado,
    topContacts,
    allDeals,
    activitiesByType,
    activitiesRecent,
    activitiesPrev,
    surveyByStatus,
    surveyByTier,
    convertedCount,
  ] = await Promise.all([
    prisma.contact.groupBy({ by: ['urgency'],  _count: { urgency: true } }),
    prisma.contact.groupBy({ by: ['type'],     _count: { type: true } }),
    prisma.deal.groupBy({ by: ['stage'], _count: { stage: true }, _sum: { amount: true } }),
    prisma.contract.groupBy({ by: ['estado'], _count: { estado: true }, _sum: { monto: true } }),

    prisma.contact.findMany({
      select: {
        id: true, institution: true, city: true, urgency: true,
        _count: { select: { deals: true, activities: true } },
      },
      orderBy: { deals: { _count: 'desc' } },
      take: 8,
    }),

    // All active deals for weighted pipeline
    prisma.deal.findMany({
      where: { stage: { notIn: ['won', 'lost'] } },
      select: { amount: true, probability: true, closingDate: true },
    }),

    // Activities by type (all time)
    prisma.activity.groupBy({ by: ['type'], _count: { type: true } }),

    // Activities in last 30 days
    prisma.activity.count({ where: { date: { gte: ago30 } } }),

    // Activities in prior 30-day window (30–60 days ago)
    prisma.activity.count({ where: { date: { gte: ago60, lt: ago30 } } }),

    // Survey submissions by status
    prisma.surveySubmission.groupBy({ by: ['status'], _count: { status: true } }),

    // Survey leads by tier
    prisma.lead.groupBy({ by: ['tier'], _count: { tier: true } }),

    // Contacts sourced from surveys
    prisma.contact.count({ where: { source: 'Encuesta de campo' } }),
  ])

  const weightedPipeline = allDeals.reduce((s, d) => s + d.amount * d.probability / 100, 0)
  const closingThisQ     = allDeals.filter(d => d.closingDate && d.closingDate <= in90).length

  const wonDeals  = dealsByStage.find(r => r.stage === 'won')
  const lostDeals = dealsByStage.find(r => r.stage === 'lost')
  const wonCount  = wonDeals?._count.stage  ?? 0
  const lostCount = lostDeals?._count.stage ?? 0
  const winRate   = wonCount + lostCount > 0 ? Math.round(wonCount / (wonCount + lostCount) * 100) : null

  const totalSubmissions = surveyByStatus.reduce((s, r) => s + r._count.status, 0)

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
      pipelineForecast={{
        rawTotal:       allDeals.reduce((s, d) => s + d.amount, 0),
        weightedTotal:  weightedPipeline,
        closingThisQ,
        wonValue:       wonDeals?._sum?.amount ?? 0,
        winRate,
      }}
      activityStats={{
        byType:        activitiesByType.map(r => ({ type: r.type, count: r._count.type })),
        last30:        activitiesRecent,
        prev30:        activitiesPrev,
      }}
      surveyFunnel={{
        total:         totalSubmissions,
        byStatus:      surveyByStatus.map(r => ({ status: r.status, count: r._count.status })),
        byTier:        surveyByTier.map(r => ({ tier: r.tier, count: r._count.tier })),
        converted:     convertedCount,
      }}
    />
  )
}
