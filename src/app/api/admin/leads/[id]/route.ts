import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/lib/survey/auth-helpers"

// PATCH /api/admin/leads/:id — update lead status / notes
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin(req)
  if (error) return error

  const { id } = await params
  const body = await req.json()
  const { status, notes, name, phone, email, company } = body as {
    status?: string
    notes?: string
    name?: string
    phone?: string
    email?: string
    company?: string
  }

  const allowed = ["new", "contacted", "converted", "discarded"]
  if (status && !allowed.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 })
  }

  const lead = await prisma.lead.update({
    where: { id },
    data: { status, notes, name, phone, email, company, updatedAt: new Date() },
  })
  return NextResponse.json(lead)
}
