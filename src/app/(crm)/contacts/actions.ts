'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function createContact(formData: FormData) {
  const institution = String(formData.get('institution') ?? '').trim()
  const type = String(formData.get('type') ?? '').trim()
  const city = String(formData.get('city') ?? '').trim()

  if (!institution || !type || !city) {
    return { error: 'Institución, tipo y ciudad son requeridos' }
  }

  const session = await getSession()

  await prisma.contact.create({
    data: {
      institution,
      type,
      city,
      phone:    String(formData.get('phone') ?? ''),
      email:    String(formData.get('email') ?? ''),
      address:  String(formData.get('address') ?? ''),
      urgency:  String(formData.get('urgency') ?? 'sin calificar'),
      sellerId: session?.userId ?? null,
    },
  })

  revalidatePath('/contacts')
  return { success: true }
}

export async function updateContact(id: string, formData: FormData) {
  const session = await getSession()
  const sellerIdRaw = formData.get('sellerId')

  await prisma.contact.update({
    where: { id },
    data: {
      institution:  String(formData.get('institution') ?? '').trim(),
      type:         String(formData.get('type') ?? '').trim(),
      city:         String(formData.get('city') ?? '').trim(),
      phone:        String(formData.get('phone') ?? ''),
      email:        String(formData.get('email') ?? ''),
      address:      String(formData.get('address') ?? ''),
      contactName:  String(formData.get('contactName') ?? ''),
      contactTitle: String(formData.get('contactTitle') ?? ''),
      urgency:      String(formData.get('urgency') ?? 'sin calificar'),
      lastContact:  new Date(),
      // Only admin can change the assigned seller
      ...(session?.role === 'admin' && sellerIdRaw !== null
        ? { sellerId: String(sellerIdRaw) || null }
        : {}),
    },
  })

  revalidatePath('/contacts')
  revalidatePath(`/contacts/${id}`)
  return { success: true }
}

export async function createActivity(contactId: string, formData: FormData) {
  const session = await getSession()
  const type    = String(formData.get('type') ?? 'note')
  const notes   = String(formData.get('notes') ?? '').trim()
  const dateVal = String(formData.get('date') ?? '')
  const date    = dateVal ? new Date(dateVal) : new Date()

  await prisma.activity.create({
    data: { contactId, type, notes, date, sellerId: session?.userId ?? null },
  })
  await prisma.contact.update({ where: { id: contactId }, data: { lastContact: date } })

  revalidatePath(`/contacts/${contactId}`)
  revalidatePath('/dashboard')
}

export async function updateActivity(id: string, formData: FormData) {
  const type    = String(formData.get('type') ?? 'note')
  const notes   = String(formData.get('notes') ?? '').trim()
  const dateVal = String(formData.get('date') ?? '')
  const date    = dateVal ? new Date(dateVal) : new Date()

  const activity = await prisma.activity.update({
    where: { id },
    data: { type, notes, date },
    select: { contactId: true },
  })

  revalidatePath(`/contacts/${activity.contactId}`)
  revalidatePath('/dashboard')
}

export async function setFollowUp(id: string, date: string | null) {
  await prisma.contact.update({
    where: { id },
    data: { nextFollowUp: date ? new Date(date) : null },
  })
  revalidatePath(`/contacts/${id}`)
  revalidatePath('/dashboard')
}

export async function deleteActivity(id: string) {
  const activity = await prisma.activity.delete({
    where: { id },
    select: { contactId: true },
  })

  revalidatePath(`/contacts/${activity.contactId}`)
  revalidatePath('/dashboard')
}

export async function completeFollowUp(contactId: string) {
  const session = await getSession()
  if (!session) return { error: 'No autorizado' }

  const now = new Date()
  await prisma.$transaction([
    prisma.contact.update({
      where: { id: contactId },
      data: { nextFollowUp: null, lastContact: now },
    }),
    prisma.activity.create({
      data: {
        contactId,
        type:     'note',
        notes:    'Seguimiento completado',
        date:     now,
        sellerId: session.userId,
      },
    }),
  ])

  revalidatePath(`/contacts/${contactId}`)
  revalidatePath('/dashboard')
  return { success: true }
}

export async function bulkUpdateUrgency(ids: string[], urgency: string) {
  const session = await getSession()
  if (!session) return { error: 'No autorizado' }
  if (!ids.length) return { error: 'Sin contactos seleccionados' }

  await prisma.contact.updateMany({
    where: { id: { in: ids } },
    data:  { urgency },
  })

  revalidatePath('/contacts')
  return { success: true }
}
