import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/lib/survey/auth-helpers"

// GET /api/admin/locations — latest location snapshot for every active surveyor
export async function GET(req: NextRequest) {
  const { error } = await requireAdmin(req)
  if (error) return error

  // Get the most recent location per surveyor using a raw group-by approach
  const surveyors = await prisma.user.findMany({
    where: { role: "surveyor" },
    select: {
      id: true,
      name: true,
      email: true,
      locations: {
        orderBy: { recordedAt: "desc" },
        take: 1,
      },
    },
  })

  const result = surveyors.map((s) => ({
    id: s.id,
    name: s.name ?? s.email,
    email: s.email,
    location: s.locations[0] ?? null,
  }))

  return NextResponse.json(result)
}
