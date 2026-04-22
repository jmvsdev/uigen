import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAuth } from "@/lib/survey/auth-helpers"

// GET /api/survey/submissions
// Surveyors see only their own; admins see all.
// Query params: templateId, status, tier, surveyorId, from, to, page, limit
export async function GET(req: NextRequest) {
  const { user, error } = await requireAuth(req)
  if (error) return error

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, Number(sp.get("page") ?? 1))
  const limit = Math.min(100, Math.max(1, Number(sp.get("limit") ?? 20)))
  const skip = (page - 1) * limit

  const where: Record<string, unknown> = {}
  if (user!.role !== "admin") where.surveyorId = user!.id
  if (sp.get("surveyorId") && user!.role === "admin") where.surveyorId = sp.get("surveyorId")
  if (sp.get("templateId")) where.templateId = sp.get("templateId")
  if (sp.get("status")) where.status = sp.get("status")
  if (sp.get("tier")) where.leadTier = sp.get("tier")
  if (sp.get("from") || sp.get("to")) {
    where.createdAt = {
      ...(sp.get("from") ? { gte: new Date(sp.get("from")!) } : {}),
      ...(sp.get("to") ? { lte: new Date(sp.get("to")!) } : {}),
    }
  }

  const [total, submissions] = await Promise.all([
    prisma.surveySubmission.count({ where }),
    prisma.surveySubmission.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        template: { select: { id: true, name: true } },
        surveyor: { select: { id: true, name: true, email: true } },
        photos: { select: { id: true, url: true, filename: true } },
        answers: { include: { field: { select: { label: true, fieldType: true } } } },
        lead: true,
      },
    }),
  ])

  return NextResponse.json({ total, page, limit, submissions })
}
