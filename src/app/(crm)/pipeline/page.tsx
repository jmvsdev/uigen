import { prisma } from '@/lib/prisma'
import { PipelineClient } from './pipeline-client'

const STAGES = ['prospect', 'qualified', 'proposal', 'negotiation', 'won', 'lost'] as const

export default async function PipelinePage() {
  const [deals, contacts] = await Promise.all([
    prisma.deal.findMany({
      include: { contact: { select: { institution: true, city: true } } },
      orderBy: { amount: 'desc' },
    }),
    prisma.contact.findMany({
      select: { id: true, institution: true, city: true },
      orderBy: { institution: 'asc' },
    }),
  ])

  const byStage = Object.fromEntries(
    STAGES.map(stage => [
      stage,
      deals
        .filter(d => d.stage === stage)
        .map(d => ({
          id:          d.id,
          stage:       d.stage,
          amount:      d.amount,
          probability: d.probability,
          equipment:   d.equipment,
          notes:       d.notes,
          daysInStage: d.daysInStage,
          closingDate: d.closingDate?.toISOString().split('T')[0] ?? null,
          institution: d.contact.institution,
          city:        d.contact.city,
          contactId:   d.contactId,
        })),
    ])
  )

  return <PipelineClient byStage={byStage} contacts={contacts} />
}
