import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/lib/survey/auth-helpers"

// GET /api/admin/leads — paginated list with filters
// Query: tier, status, from, to, page, limit
export async function GET(req: NextRequest) {
  const { error } = await requireAdmin(req)
  if (error) return error

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, Number(sp.get("page") ?? 1))
  const limit = Math.min(100, Math.max(1, Number(sp.get("limit") ?? 20)))
  const skip = (page - 1) * limit

  const where: Record<string, unknown> = {}
  if (sp.get("tier")) where.tier = sp.get("tier")
  if (sp.get("status")) where.status = sp.get("status")
  if (sp.get("from") || sp.get("to")) {
    where.createdAt = {
      ...(sp.get("from") ? { gte: new Date(sp.get("from")!) } : {}),
      ...(sp.get("to") ? { lte: new Date(sp.get("to")!) } : {}),
    }
  }

  const [total, leads] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ tier: "asc" }, { score: "desc" }],
      include: {
        submission: {
          include: {
            template: { select: { name: true } },
            surveyor: { select: { name: true, email: true } },
            answers: { include: { field: { select: { label: true } } } },
          },
        },
      },
    }),
  ])

  return NextResponse.json({ total, page, limit, leads })
}
