import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAuth } from "@/lib/survey/auth-helpers"

// GET /api/survey/submissions/:id
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireAuth(req)
  if (error) return error

  const { id } = await params
  const sub = await prisma.surveySubmission.findUnique({
    where: { id },
    include: {
      template: { include: { fields: { orderBy: { order: "asc" } } } },
      surveyor: { select: { id: true, name: true, email: true } },
      photos: true,
      answers: { include: { field: { select: { label: true, fieldType: true, order: true } } } },
      lead: true,
    },
  })

  if (!sub) return NextResponse.json({ error: "Not found" }, { status: 404 })
  if (user!.role !== "admin" && sub.surveyorId !== user!.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  return NextResponse.json(sub)
}

// PATCH /api/survey/submissions/:id — validate / reject (admin)
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireAuth(req)
  if (error) return error

  if (user!.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json()
  const { status } = body as { status: "validated" | "rejected" | "pending" }

  const allowed = ["pending", "validated", "rejected"]
  if (!allowed.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 })
  }

  const updated = await prisma.surveySubmission.update({
    where: { id },
    data: { status },
  })
  return NextResponse.json(updated)
}
