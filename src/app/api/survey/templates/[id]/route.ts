import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin, requireAuth } from "@/lib/survey/auth-helpers"

// GET /api/survey/templates/:id
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAuth(req)
  if (error) return error

  const { id } = await params
  const template = await prisma.surveyTemplate.findUnique({
    where: { id },
    include: { fields: { orderBy: { order: "asc" } } },
  })
  if (!template) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(template)
}

// PATCH /api/survey/templates/:id — toggle active / update (admin only)
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin(req)
  if (error) return error

  const { id } = await params
  const body = await req.json()
  const template = await prisma.surveyTemplate.update({
    where: { id },
    data: { ...body, updatedAt: new Date() },
    include: { fields: { orderBy: { order: "asc" } } },
  })
  return NextResponse.json(template)
}

// DELETE /api/survey/templates/:id — soft delete (admin only)
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin(req)
  if (error) return error

  const { id } = await params
  await prisma.surveyTemplate.update({ where: { id }, data: { isActive: false } })
  return NextResponse.json({ ok: true })
}
