import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/lib/survey/auth-helpers"

// GET /api/admin/dashboard — aggregated stats for the dashboard
export async function GET(req: NextRequest) {
  const { error } = await requireAdmin(req)
  if (error) return error

  const now = new Date()
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfWeek = new Date(startOfDay)
  startOfWeek.setDate(startOfDay.getDate() - startOfDay.getDay())

  const [
    totalSubmissions,
    todaySubmissions,
    weekSubmissions,
    pendingValidation,
    totalSurveyors,
    leadsByTier,
    recentSubmissions,
    submissionsByStatus,
  ] = await Promise.all([
    prisma.surveySubmission.count(),
    prisma.surveySubmission.count({ where: { createdAt: { gte: startOfDay } } }),
    prisma.surveySubmission.count({ where: { createdAt: { gte: startOfWeek } } }),
    prisma.surveySubmission.count({ where: { status: "pending" } }),
    prisma.user.count({ where: { role: "surveyor" } }),
    // Leads by tier
    prisma.lead.groupBy({ by: ["tier"], _count: true }),
    // Last 5 submissions
    prisma.surveySubmission.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        template: { select: { name: true } },
        surveyor: { select: { name: true, email: true } },
      },
    }),
    // Submissions by status
    prisma.surveySubmission.groupBy({ by: ["status"], _count: true }),
  ])

  const tierMap: Record<string, number> = { high: 0, medium: 0, low: 0 }
  for (const r of leadsByTier) tierMap[r.tier] = (r._count as number)

  const statusMap: Record<string, number> = {}
  for (const r of submissionsByStatus) statusMap[r.status] = (r._count as number)

  return NextResponse.json({
    submissions: {
      total: totalSubmissions,
      today: todaySubmissions,
      thisWeek: weekSubmissions,
      pendingValidation,
    },
    surveyors: { total: totalSurveyors },
    leads: {
      high: tierMap.high,
      medium: tierMap.medium,
      low: tierMap.low,
      total: tierMap.high + tierMap.medium + tierMap.low,
    },
    submissionsByStatus: statusMap,
    recentSubmissions,
  })
}
