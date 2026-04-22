import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAuth } from "@/lib/survey/auth-helpers"

// POST /api/survey/location — surveyor pushes GPS position
export async function POST(req: NextRequest) {
  const { user, error } = await requireAuth(req)
  if (error) return error

  const body = await req.json()
  const { latitude, longitude, accuracy } = body as {
    latitude: number
    longitude: number
    accuracy?: number
  }

  if (typeof latitude !== "number" || typeof longitude !== "number") {
    return NextResponse.json({ error: "latitude and longitude required" }, { status: 400 })
  }

  const loc = await prisma.surveyorLocation.create({
    data: { userId: user!.id, latitude, longitude, accuracy },
  })

  return NextResponse.json(loc, { status: 201 })
}

// GET /api/survey/location — latest location for the authenticated surveyor
export async function GET(req: NextRequest) {
  const { user, error } = await requireAuth(req)
  if (error) return error

  const loc = await prisma.surveyorLocation.findFirst({
    where: { userId: user!.id },
    orderBy: { recordedAt: "desc" },
  })
  return NextResponse.json(loc ?? null)
}
