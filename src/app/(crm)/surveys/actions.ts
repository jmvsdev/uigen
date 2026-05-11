'use server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { revalidatePath } from 'next/cache'

export async function validateSubmission(id: string) {
  await prisma.surveySubmission.update({ where: { id }, data: { status: 'validated' } })
  revalidatePath('/surveys')
}

export async function rejectSubmission(id: string) {
  await prisma.surveySubmission.update({ where: { id }, data: { status: 'rejected' } })
  revalidatePath('/surveys')
}

export async function convertLeadToContact(submissionId: string): Promise<{ contactId: string } | { error: string }> {
  const session = await getSession()

  const submission = await prisma.surveySubmission.findUnique({
    where: { id: submissionId },
    include: {
      lead: true,
      answers: { include: { field: { select: { label: true } } } },
    },
  })

  if (!submission) return { error: 'Encuesta no encontrada' }
  if (!submission.lead) return { error: 'Sin lead asociado' }

  const lead = submission.lead

  const getAnswer = (label: string) =>
    submission.answers.find(a => a.field.label.toLowerCase().includes(label.toLowerCase()))?.value ?? ''

  const phone = lead.phone || getAnswer('teléfono') || getAnswer('telefono')
  const email = lead.email || getAnswer('email')

  const contact = await prisma.contact.create({
    data: {
      institution:  lead.company || lead.name || 'Sin nombre',
      type:         'Consultorio',
      city:         'Monterrey',
      phone,
      email,
      contactName:  lead.name ?? '',
      urgency:      lead.tier === 'high' ? 'caliente' : lead.tier === 'medium' ? 'tibio' : 'frio',
      source:       'Encuesta de campo',
      address:      submission.address ?? '',
      sellerId:     session?.userId ?? null,
    },
  })

  await prisma.activity.create({
    data: {
      contactId: contact.id,
      type:      'note',
      date:      submission.createdAt,
      notes:     `Convertido desde encuesta. Score: ${lead.score}pts (${lead.tier}). Encuestador registró interés en campo.`,
      sellerId:  session?.userId ?? null,
    },
  })

  if (submission.status === 'pending') {
    await prisma.surveySubmission.update({ where: { id: submissionId }, data: { status: 'validated' } })
  }

  revalidatePath('/surveys')
  revalidatePath('/contacts')

  return { contactId: contact.id }
}

export type SubmissionDetail = {
  latitude:  number | null
  longitude: number | null
  lead: {
    phone: string | null
    email: string | null
  } | null
  answers: { label: string; fieldType: string; value: string }[]
  photos:  { id: string; url: string; originalName: string }[]
}

export async function getSubmissionDetail(id: string): Promise<SubmissionDetail | null> {
  const session = await getSession()
  if (!session) return null

  const sub = await prisma.surveySubmission.findUnique({
    where: { id },
    include: {
      lead:    { select: { phone: true, email: true } },
      answers: {
        include: { field: { select: { label: true, fieldType: true, order: true } } },
        orderBy: { field: { order: 'asc' } },
      },
      photos: {
        select:  { id: true, url: true, originalName: true },
        orderBy: { createdAt: 'asc' },
      },
    },
  })

  if (!sub) return null

  return {
    latitude:  sub.latitude  ?? null,
    longitude: sub.longitude ?? null,
    lead: sub.lead
      ? { phone: sub.lead.phone ?? null, email: sub.lead.email ?? null }
      : null,
    answers: sub.answers
      .filter(a => a.field.fieldType !== 'photo')
      .map(a => ({ label: a.field.label, fieldType: a.field.fieldType, value: a.value })),
    photos: sub.photos.map(p => ({ id: p.id, url: p.url, originalName: p.originalName })),
  }
}
