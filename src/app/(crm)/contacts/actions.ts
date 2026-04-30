'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'

export async function createContact(formData: FormData) {
  const institution = String(formData.get('institution') ?? '').trim()
  const type = String(formData.get('type') ?? '').trim()
  const city = String(formData.get('city') ?? '').trim()

  if (!institution || !type || !city) {
    return { error: 'Institución, tipo y ciudad son requeridos' }
  }

  await prisma.contact.create({
    data: {
      institution,
      type,
      city,
      phone: String(formData.get('phone') ?? ''),
      email: String(formData.get('email') ?? ''),
      address: String(formData.get('address') ?? ''),
      urgency: String(formData.get('urgency') ?? 'sin calificar'),
    },
  })

  revalidatePath('/contacts')
  return { success: true }
}

export async function updateContact(id: string, formData: FormData) {
  await prisma.contact.update({
    where: { id },
    data: {
      institution: String(formData.get('institution') ?? '').trim(),
      type: String(formData.get('type') ?? '').trim(),
      city: String(formData.get('city') ?? '').trim(),
      phone: String(formData.get('phone') ?? ''),
      email: String(formData.get('email') ?? ''),
      address: String(formData.get('address') ?? ''),
      contactName: String(formData.get('contactName') ?? ''),
      contactTitle: String(formData.get('contactTitle') ?? ''),
      urgency: String(formData.get('urgency') ?? 'sin calificar'),
    },
  })

  revalidatePath('/contacts')
  revalidatePath(`/contacts/${id}`)
  return { success: true }
}
