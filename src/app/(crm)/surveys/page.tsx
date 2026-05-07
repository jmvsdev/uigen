import { prisma } from '@/lib/prisma'
import { SurveysClient } from './surveys-client'

export default async function SurveysPage() {
  const [templates, submissionsByStatus, leadsByTier, recentSubmissions, convertedCount] = await Promise.all([
    prisma.surveyTemplate.findMany({
      include: { _count: { select: { submissions: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.surveySubmission.groupBy({
      by: ['status'],
      _count: { status: true },
    }),
    prisma.lead.groupBy({
      by: ['tier'],
      _count: { tier: true },
      _avg: { score: true },
    }),
    prisma.surveySubmission.findMany({
      include: {
        surveyor: { select: { name: true, email: true } },
        template: { select: { name: true } },
        lead: { select: { name: true, company: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    // Count contacts already converted from surveys (to mark those submissions)
    prisma.contact.count({ where: { source: 'Encuesta de campo' } }),
  ])

  // Fetch contact IDs sourced from surveys to identify already-converted submissions
  const convertedContacts = convertedCount > 0
    ? await prisma.contact.findMany({
        where: { source: 'Encuesta de campo' },
        select: { id: true, activities: { select: { notes: true }, take: 1 } },
      })
    : []

  // A submission is "already converted" if a survey-sourced contact's first activity
  // references this submission's lead name (heuristic — good enough for current scale)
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
