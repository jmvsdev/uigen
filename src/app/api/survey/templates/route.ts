import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin, requireAuth } from "@/lib/survey/auth-helpers"

// GET /api/survey/templates — list active templates (all authenticated users)
export async function GET(req: NextRequest) {
  const { error } = await requireAuth(req)
  if (error) return error

  const templates = await prisma.surveyTemplate.findMany({
    where: { isActive: true },
    include: { fields: { orderBy: { order: "asc" } } },
    orderBy: { createdAt: "desc" },
  })
  return NextResponse.json(templates)
}

// POST /api/survey/templates — create template (admin only)
export async function POST(req: NextRequest) {
  const { error } = await requireAdmin(req)
  if (error) return error

  const body = await req.json()
  const { name, description, fields } = body as {
    name: string
    description?: string
    fields: Array<{
      label: string
      fieldType: string
      options?: string
      isRequired?: boolean
      order: number
      leadWeight?: number
      leadRules?: string
    }>
  }

  if (!name || !Array.isArray(fields)) {
    return NextResponse.json({ error: "name and fields are required" }, { status: 400 })
  }

  const template = await prisma.surveyTemplate.create({
    data: {
      name,
      description,
      fields: {
        create: fields.map((f) => ({
          label: f.label,
          fieldType: f.fieldType,
          options: f.options,
          isRequired: f.isRequired ?? false,
          order: f.order,
          leadWeight: f.leadWeight ?? 0,
          leadRules: f.leadRules,
        })),
      },
    },
    include: { fields: { orderBy: { order: "asc" } } },
  })

  return NextResponse.json(template, { status: 201 })
}
