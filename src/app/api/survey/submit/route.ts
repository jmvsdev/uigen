import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAuth } from "@/lib/survey/auth-helpers"
import { classifyLead, AnswerInput } from "@/lib/survey/lead-classifier"

/**
 * POST /api/survey/submit
 * Body: {
 *   templateId: string
 *   latitude?: number
 *   longitude?: number
 *   address?: string
 *   answers: Array<{ fieldId: string; value: string }>
 *   photos?: Array<{ filename: string; originalName: string; mimeType: string; size: number; url: string }>
 *   // For offline sync, optionally pass syncedAt timestamp
 *   syncedAt?: string
 * }
 */
export async function POST(req: NextRequest) {
  const { user, error } = await requireAuth(req)
  if (error) return error

  const body = await req.json()
  const { templateId, latitude, longitude, address, answers, photos, syncedAt } = body as {
    templateId: string
    latitude?: number
    longitude?: number
    address?: string
    answers: Array<{ fieldId: string; value: string }>
    photos?: Array<{ filename: string; originalName: string; mimeType: string; size: number; url: string }>
    syncedAt?: string
  }

  if (!templateId || !Array.isArray(answers)) {
    return NextResponse.json({ error: "templateId and answers are required" }, { status: 400 })
  }

  // Load template fields for lead scoring
  const template = await prisma.surveyTemplate.findUnique({
    where: { id: templateId },
    include: { fields: true },
  })
  if (!template) {
    return NextResponse.json({ error: "Template not found" }, { status: 404 })
  }

  // Build answer inputs for classifier
  const fieldMap = new Map(template.fields.map((f) => [f.id, f]))
  const scorableAnswers: AnswerInput[] = answers
    .filter((a) => fieldMap.has(a.fieldId))
    .map((a) => {
      const field = fieldMap.get(a.fieldId)!
      return {
        fieldId: a.fieldId,
        label: field.label,
        value: a.value,
        leadWeight: field.leadWeight,
        leadRules: field.leadRules,
      }
    })

  const classification = classifyLead(scorableAnswers)

  // Create submission in a transaction
  const submission = await prisma.$transaction(async (tx) => {
    const sub = await tx.surveySubmission.create({
      data: {
        templateId,
        surveyorId: user!.id,
        latitude,
        longitude,
        address,
        leadScore: classification.score,
        leadTier: classification.tier,
        syncedAt: syncedAt ? new Date(syncedAt) : new Date(),
        answers: {
          create: answers.map((a) => ({ fieldId: a.fieldId, value: a.value })),
        },
        photos: photos
          ? { create: photos }
          : undefined,
      },
      include: { answers: true, photos: true },
    })

    // Create lead record
    await tx.lead.create({
      data: {
        submissionId: sub.id,
        tier: classification.tier,
        score: classification.score,
      },
    })

    return sub
  })

  return NextResponse.json(
    { submissionId: submission.id, leadTier: classification.tier, leadScore: classification.score },
    { status: 201 }
  )
}
