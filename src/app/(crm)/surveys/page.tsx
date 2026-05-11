import { getScopedPrisma } from '@/lib/prisma-rls'
import { SurveysClient } from './surveys-client'

export default async function SurveysPage() {
  const { db } = await getScopedPrisma()

  const [templates, submissionsByStatus, leadsByTier, recentSubmissions, convertedCount] = await Promise.all([
    db.surveyTemplate.findMany({
      include: { _count: { select: { submissions: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    db.surveySubmission.groupBy({
      by: ['status'],
      _count: { status: true },
    }),
    db.lead.groupBy({
      by: ['tier'],
      _count: { tier: true },
      _avg: { score: true },
    }),
    db.surveySubmission.findMany({
      include: {
        surveyor: { select: { name: true, email: true } },
        template: { select: { name: true } },
        lead: { select: { name: true, company: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    db.contact.count({ where: { source: 'Encuesta de campo' } }),
  ])

  const convertedContacts = convertedCount > 0
    ? await db.contact.findMany({
        where: { source: 'Encuesta de campo' },
        select: { id: true, activities: { select: { notes: true }, take: 1 } },
      })
    : []

  const convertedLeadNames = new Set(
    convertedContacts.flatMap(c => c.activities.map(a => a.notes))
  )

  const totalSubmissions = submissionsByStatus.reduce((s, r) => s + r._count.status, 0)
  const pending = submissionsByStatus.find(r => r.status === 'pending')?._count.status ?? 0

  return (
    <SurveysClient
      templates={templates.map(t => ({
        id: t.id,
        name: t.name,
        description: t.description,
        isActive: t.isActive,
        submissionCount: t._count.submissions,
      }))}
      totalSubmissions={totalSubmissions}
      pending={pending}
      submissionsByStatus={submissionsByStatus.map(r => ({ status: r.status, count: r._count.status }))}
      leadsByTier={leadsByTier.map(r => ({
        tier: r.tier,
        count: r._count.tier,
        avgScore: Math.round(r._avg.score ?? 0),
      }))}
      recentSubmissions={recentSubmissions.map(s => ({
        id: s.id,
        surveyorName: s.surveyor.name ?? s.surveyor.email,
        templateName: s.template.name,
        status: s.status,
        leadScore: s.leadScore,
        leadTier: s.leadTier,
        leadName: s.lead?.name ?? null,
        leadCompany: s.lead?.company ?? null,
        address: s.address,
        createdAt: s.createdAt.toISOString(),
        alreadyConverted: s.lead?.name
          ? [...convertedLeadNames].some(n => n.includes(`Score: ${s.leadScore}`))
          : false,
      }))}
    />
  )
}
